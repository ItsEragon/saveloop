"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTab } from "@/components/ui/liqui/tabs";
import GlassTabPill, { type GlassTabPillHandle } from "@/components/ui/GlassTabPill";
import { cn } from "@/lib/utils";

// Keep SaveLoop's full-pill segmented control instead of liqui's default
// 11px squircle indicator (see TabsList/TabsTab classes in liqui/tabs.tsx).
const PILL_CORNER_STYLE: CSSProperties & Record<"--lq-tab-r" | "--lq-tab-corner", string> = {
  "--lq-tab-r": "999px",
  "--lq-tab-corner": "superellipse(1)",
};

const COPY_TAB_CLASS =
  "relative flex flex-1 items-center justify-center gap-1.5 rounded-[var(--lq-tab-r)] [corner-shape:var(--lq-tab-corner)] border-none bg-transparent px-3.5 py-[7px] font-[inherit] text-[13px] leading-tight font-medium whitespace-nowrap text-[var(--lq-text)]";

const SCRUB_SLOP = 6;

interface ScrubTab {
  el: HTMLElement;
  offsetLeft: number;
  offsetWidth: number;
}

interface ScrubGesture {
  pointerId: number;
  startX: number;
  startY: number;
  startLocalX: number;
  startOffsetLeft: number;
  minX: number;
  maxX: number;
  list: HTMLElement;
  tabs: ScrubTab[];
  scrubbing: boolean;
  previewIndex: number | null;
}

export interface GlassTabItem {
  value: string;
  label: string;
  href?: string;
  count?: number | null;
}

export interface GlassTabsProps {
  value: string;
  onValueChange?: (value: string) => void;
  items: GlassTabItem[];
  label?: string;
  fluid?: boolean;
  linkScroll?: boolean;
  className?: string;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function readTabs(list: HTMLElement): ScrubTab[] {
  return Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]')).map((el) => ({
    el,
    offsetLeft: el.offsetLeft,
    offsetWidth: el.offsetWidth,
  }));
}

// The track grows 1.05 in screen space while pressed, so pointer positions
// are mapped back into the track's unscaled layout coordinates.
function listLocalX(list: HTMLElement, clientX: number) {
  const rect = list.getBoundingClientRect();
  return rect.width > 0 ? ((clientX - rect.left) / rect.width) * list.offsetWidth : 0;
}

function isInsideList(list: HTMLElement, clientX: number, clientY: number) {
  const rect = list.getBoundingClientRect();
  return (
    clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom
  );
}

function tabIndexAtLocalX(tabs: ScrubTab[], localX: number) {
  if (!tabs.length) return 0;
  if (localX < tabs[0].offsetLeft) return 0;
  for (let index = 0; index < tabs.length; index++) {
    if (localX <= tabs[index].offsetLeft + tabs[index].offsetWidth) return index;
  }
  return tabs.length - 1;
}

function isInsideRect(rect: DOMRect, clientX: number, clientY: number) {
  return (
    clientX >= rect.left &&
    clientX <= rect.right &&
    clientY >= rect.top &&
    clientY <= rect.bottom
  );
}

export default function GlassTabs({
  value,
  onValueChange,
  items,
  label = "Filter",
  fluid = false,
  linkScroll = false,
  className = "",
}: GlassTabsProps) {
  const router = useRouter();
  const isLinkMode = items.some((item) => item.href);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<GlassTabPillHandle | null>(null);
  const pressedItemRef = useRef<HTMLElement | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const clickGuardRef = useRef<(() => void) | null>(null);
  const gestureRef = useRef<ScrubGesture | null>(null);
  const valueRef = useRef(value);
  const [listBox, setListBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const settle = useCallback((target?: HTMLElement | null) => {
    const container = rootRef.current;
    if (!container) return;
    const item =
      target ?? container.querySelector<HTMLElement>('[role="tab"][data-active]') ?? null;
    if (!item || item.offsetWidth === 0) return;
    pillRef.current?.place(item.offsetLeft, item.offsetWidth);
    pillRef.current?.show(true);
  }, []);

  const clearPreview = useCallback(() => {
    const list = rootRef.current?.querySelector<HTMLElement>('[role="tablist"]');
    if (!list) return;
    for (const tab of list.querySelectorAll<HTMLElement>('[data-scrub-over]')) {
      tab.removeAttribute("data-scrub-over");
    }
  }, []);

  const setPreview = useCallback((tabs: ScrubTab[], index: number | null) => {
    tabs.forEach((tab, tabIndex) => {
      if (tabIndex === index) tab.el.setAttribute("data-scrub-over", "");
      else tab.el.removeAttribute("data-scrub-over");
    });
  }, []);

  // A drag that ended over an anchor or value tab would otherwise fire a click
  // on release and select/navigate a second time (or after a cancelled drag).
  const blockNextClick = useCallback(() => {
    clickGuardRef.current?.();
    let timer = 0;
    const cleanup = () => {
      window.removeEventListener("click", onClick, true);
      window.clearTimeout(timer);
      clickGuardRef.current = null;
    };
    const onClick = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      cleanup();
    };
    window.addEventListener("click", onClick, true);
    // Touch browsers can delay the synthesized click after pointerup.
    timer = window.setTimeout(cleanup, 500);
    clickGuardRef.current = cleanup;
  }, []);

  useEffect(() => {
    const container = rootRef.current;
    if (!container) return undefined;
    const list = container.querySelector<HTMLElement>('[role="tablist"]');
    if (!list) return undefined;

    const measure = () => {
      const width = list.offsetWidth;
      const height = list.offsetHeight;
      setListBox((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height },
      );
    };

    settle();
    measure();

    const observer = new MutationObserver(() => {
      if (!gestureRef.current?.scrubbing) settle();
    });
    observer.observe(list, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-active"],
    });

    const resize = new ResizeObserver(() => {
      measure();
      if (!gestureRef.current?.scrubbing) settle();
    });
    resize.observe(list);
    for (const tab of list.querySelectorAll<HTMLElement>('[role="tab"]')) resize.observe(tab);

    return () => {
      observer.disconnect();
      resize.disconnect();
    };
  }, [isLinkMode, items.length, settle]);

  const release = useCallback(
    (event: PointerEvent, gesture: ScrubGesture) => {
      const scrubbing = gesture.scrubbing;
      if (gestureRef.current === gesture) gestureRef.current = null;
      cleanupRef.current?.();
      cleanupRef.current = null;

      const pressed = pressedItemRef.current;
      pressedItemRef.current = null;
      clearPreview();
      pillRef.current?.press(false);

      if (!scrubbing) {
        let releasedInside = false;
        if (event.type !== "pointercancel" && pressed) {
          const rect = pressed.getBoundingClientRect();
          releasedInside = isInsideRect(rect, event.clientX, event.clientY);
        }
        // Stay on the pressed tab while activation/navigation completes; only
        // an outside release or cancellation springs back to the active tab.
        if (!releasedInside) settle();
        return;
      }

      pillRef.current?.endScrub();
      blockNextClick();

      if (
        event.type === "pointercancel" ||
        !isInsideList(gesture.list, event.clientX, event.clientY)
      ) {
        settle();
        return;
      }

      const index = tabIndexAtLocalX(
        gesture.tabs,
        listLocalX(gesture.list, event.clientX),
      );
      const tab = items[index];
      const target = gesture.tabs[index];
      if (!tab || !target) {
        settle();
        return;
      }

      settle(target.el);
      if (tab.value === valueRef.current) return;
      if (tab.href) {
        router.push(tab.href, { scroll: linkScroll });
      } else {
        onValueChange?.(tab.value);
      }
    },
    [blockNextClick, clearPreview, items, linkScroll, onValueChange, router, settle],
  );

  const cancelGesture = useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    if (gestureRef.current?.scrubbing) pillRef.current?.endScrub();
    gestureRef.current = null;
    clearPreview();
    pressedItemRef.current = null;
    pillRef.current?.press(false);
  }, [clearPreview]);

  useEffect(
    () => () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
      clickGuardRef.current?.();
      clickGuardRef.current = null;
    },
    [],
  );

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (gestureRef.current) return;
    // A fresh press is a new intent; only a trailing click from the last drag
    // should stay blocked.
    clickGuardRef.current?.();
    clickGuardRef.current = null;
    const item = (event.target as HTMLElement).closest<HTMLElement>("[data-tabs-press]");
    if (!item || item.getAttribute("aria-disabled") === "true") return;
    if (item instanceof HTMLButtonElement && item.disabled) return;
    const list = rootRef.current?.querySelector<HTMLElement>('[role="tablist"]');
    if (!list) return;

    cancelGesture();
    const tabs = readTabs(list);
    const selectedGeometry = tabs.find((tab) => tab.el === item);
    if (!selectedGeometry || !tabs.length) return;
    const last = tabs[tabs.length - 1];
    const pressedIndex = tabs.findIndex((tab) => tab.el === item);
    const gesture: ScrubGesture = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startLocalX: listLocalX(list, event.clientX),
      startOffsetLeft: selectedGeometry.offsetLeft,
      minX: tabs[0].offsetLeft,
      maxX: Math.max(
        tabs[0].offsetLeft,
        last.offsetLeft + last.offsetWidth - selectedGeometry.offsetWidth,
      ),
      list,
      tabs,
      scrubbing: false,
      previewIndex: pressedIndex >= 0 ? pressedIndex : null,
    };
    gestureRef.current = gesture;

    pressedItemRef.current = item;
    settle(item);
    pillRef.current?.press(true);
    if (pressedIndex >= 0) setPreview(tabs, pressedIndex);

    const captureTarget = event.currentTarget;
    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== gesture.pointerId) return;
      const dx = moveEvent.clientX - gesture.startX;
      const dy = moveEvent.clientY - gesture.startY;
      if (!gesture.scrubbing) {
        if (Math.abs(dx) < SCRUB_SLOP) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.2 && Math.abs(dy) > SCRUB_SLOP) return;
        gesture.scrubbing = true;
        pillRef.current?.beginScrub();
        try {
          captureTarget.setPointerCapture(gesture.pointerId);
        } catch {
          // Pointer capture is an enhancement; window listeners still track it.
        }
      }
      const localX = listLocalX(gesture.list, moveEvent.clientX);
      const pillX = clamp(
        gesture.startOffsetLeft + (localX - gesture.startLocalX),
        gesture.minX,
        gesture.maxX,
      );
      pillRef.current?.scrubTo(pillX);

      const inside = isInsideList(gesture.list, moveEvent.clientX, moveEvent.clientY);
      const nextPreview = inside ? tabIndexAtLocalX(gesture.tabs, localX) : null;
      if (nextPreview !== gesture.previewIndex) {
        gesture.previewIndex = nextPreview;
        setPreview(gesture.tabs, nextPreview);
      }
    };
    const onEnd = (endEvent: PointerEvent) => {
      if (endEvent.pointerId !== gesture.pointerId) return;
      try {
        if (captureTarget.hasPointerCapture(gesture.pointerId)) {
          captureTarget.releasePointerCapture(gesture.pointerId);
        }
      } catch {
        // Ignore capture errors on cancelled pointers.
      }
      release(endEvent, gesture);
    };

    cleanupRef.current = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
  }

  function preventDrag(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
  }

  const tabClass = `min-h-11 gap-1 ${
    fluid ? "px-1 text-xs sm:px-3 sm:text-sm" : "px-2 text-[13px] sm:px-3 sm:text-sm"
  }`;
  const copyTabClass = cn(COPY_TAB_CLASS, tabClass);

  const renderLabel = (item: GlassTabItem) => (
    <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
      <span>{item.label}</span>
      {item.count !== undefined && item.count !== null ? (
        <span className="text-xs font-medium tabular-nums opacity-70 sm:text-xs">
          {item.count}
        </span>
      ) : null}
    </span>
  );

  const lensCopy = (
    <div
      aria-hidden="true"
      data-lens-copy=""
      className="pointer-events-none absolute top-0 left-0 flex select-none p-[3px]"
      style={{
        width: listBox.width || undefined,
        height: listBox.height || undefined,
        visibility: listBox.width ? "visible" : "hidden",
      }}
    >
      {items.map((item) => (
        <div key={item.value} className={copyTabClass}>
          <span className="inline-flex origin-center scale-[1.12] items-baseline gap-1.5 whitespace-nowrap">
            <span>{item.label}</span>
            {item.count !== undefined && item.count !== null ? (
              <span className="text-xs font-medium tabular-nums opacity-70 sm:text-xs">
                {item.count}
              </span>
            ) : null}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        // Base UI activates a non-active tab on focus (mouse pointerdown).
        // Hold that change until release so a scrub never previews as committed.
        if (gestureRef.current) return;
        onValueChange?.(String(next));
      }}
      className={className || (fluid ? "w-full sm:w-[300px]" : "w-full sm:w-[330px]")}
    >
      <div
        ref={rootRef}
        onPointerDown={handlePointerDown}
        onDragStart={preventDrag}
        className="touch-pan-y select-none"
      >
        <TabsList
          aria-label={label}
          activateOnFocus={!isLinkMode}
          style={PILL_CORNER_STYLE}
          className="glass-tabs-track"
        >
          {items.map((item) =>
            item.href ? (
              <TabsTab
                key={item.value}
                value={item.value}
                nativeButton={false}
                render={<Link href={item.href} scroll={linkScroll} draggable={false} />}
                className={tabClass}
                data-tabs-press=""
              >
                {renderLabel(item)}
              </TabsTab>
            ) : (
              <TabsTab
                key={item.value}
                value={item.value}
                className={tabClass}
                data-tabs-press=""
              >
                {renderLabel(item)}
              </TabsTab>
            ),
          )}
          <GlassTabPill ref={pillRef} lensContent={lensCopy} />
        </TabsList>
      </div>
    </Tabs>
  );
}
