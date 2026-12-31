"use client";

import { useCallback, useEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { Tabs, TabsList, TabsTab } from "@/components/ui/liqui/tabs";
import GlassTabPill, { type GlassTabPillHandle } from "@/components/ui/GlassTabPill";

// Keep SaveLoop's full-pill segmented control instead of liqui's default
// 11px squircle indicator (see TabsList/TabsTab classes in liqui/tabs.tsx).
const PILL_CORNER_STYLE: CSSProperties & Record<"--lq-tab-r" | "--lq-tab-corner", string> = {
  "--lq-tab-r": "999px",
  "--lq-tab-corner": "superellipse(1)",
};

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

export default function GlassTabs({
  value,
  onValueChange,
  items,
  label = "Filter",
  fluid = false,
  linkScroll = false,
  className = "",
}: GlassTabsProps) {
  const isLinkMode = items.some((item) => item.href);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<GlassTabPillHandle | null>(null);
  const pressedItemRef = useRef<HTMLElement | null>(null);
  const sunkRef = useRef<HTMLElement | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const settle = useCallback((target?: HTMLElement | null) => {
    const container = rootRef.current;
    if (!container) return;
    const item =
      target ?? container.querySelector<HTMLElement>('[role="tab"][data-active]') ?? null;
    if (!item || item.offsetWidth === 0) return;
    pillRef.current?.place(item.offsetLeft, item.offsetWidth);
    pillRef.current?.show(true);
  }, []);

  useEffect(() => {
    const container = rootRef.current;
    if (!container) return undefined;
    const list = container.querySelector<HTMLElement>('[role="tablist"]');
    if (!list) return undefined;

    settle();

    const observer = new MutationObserver(() => {
      settle();
    });
    observer.observe(list, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-active"],
    });

    const resize = new ResizeObserver(() => {
      if (!pressedItemRef.current) settle();
    });
    resize.observe(list);
    for (const tab of list.querySelectorAll<HTMLElement>('[role="tab"]')) resize.observe(tab);

    return () => {
      observer.disconnect();
      resize.disconnect();
    };
  }, [isLinkMode, items.length, settle]);

  const release = useCallback(
    (event?: PointerEvent) => {
      cleanupRef.current?.();
      cleanupRef.current = null;
      const pressed = pressedItemRef.current;
      pillRef.current?.press(false);
      if (sunkRef.current) sunkRef.current.style.scale = "1";
      pressedItemRef.current = null;
      sunkRef.current = null;

      let releasedInside = false;
      if (event && event.type !== "pointercancel" && pressed) {
        const rect = pressed.getBoundingClientRect();
        releasedInside =
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom;
      }
      // Stay on the pressed tab while activation/navigation completes; only
      // an outside release or cancellation springs back to the active tab.
      if (!releasedInside) settle();
    },
    [settle],
  );

  useEffect(
    () => () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    },
    [],
  );

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const item = (event.target as HTMLElement).closest<HTMLElement>("[data-tabs-press]");
    if (!item || item.getAttribute("aria-disabled") === "true") return;
    if (item instanceof HTMLButtonElement && item.disabled) return;

    cleanupRef.current?.();
    if (sunkRef.current) sunkRef.current.style.scale = "1";
    pressedItemRef.current = item;
    sunkRef.current = item.firstElementChild as HTMLElement | null;
    if (sunkRef.current) sunkRef.current.style.scale = "0.9";

    settle(item);
    pillRef.current?.press(true);

    const onRelease = (event: PointerEvent) => release(event);
    cleanupRef.current = () => {
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
    };
    window.addEventListener("pointerup", onRelease);
    window.addEventListener("pointercancel", onRelease);
  }

  return (
    <Tabs
      value={value}
      onValueChange={(next) => onValueChange?.(String(next))}
      className={className || (fluid ? "w-full sm:w-[300px]" : "w-full sm:w-[330px]")}
    >
      <div ref={rootRef} onPointerDown={handlePointerDown}>
        <TabsList aria-label={label} activateOnFocus={!isLinkMode} style={PILL_CORNER_STYLE}>
          {items.map((item) => {
            const content = (
              <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap transition-[scale] duration-150">
                <span>{item.label}</span>
                {item.count !== undefined && item.count !== null ? (
                  <span className="text-[11px] font-semibold tabular-nums opacity-70 sm:text-xs">
                    {item.count}
                  </span>
                ) : null}
              </span>
            );
            const tabClass = `min-h-11 gap-1 ${
              fluid ? "px-1 text-xs sm:px-3 sm:text-sm" : "px-2 text-[13px] sm:px-3 sm:text-sm"
            }`;

            return item.href ? (
              <TabsTab
                key={item.value}
                value={item.value}
                nativeButton={false}
                render={<Link href={item.href} scroll={linkScroll} />}
                className={tabClass}
                data-tabs-press=""
              >
                {content}
              </TabsTab>
            ) : (
              <TabsTab
                key={item.value}
                value={item.value}
                className={tabClass}
                data-tabs-press=""
              >
                {content}
              </TabsTab>
            );
          })}
          <GlassTabPill ref={pillRef} />
        </TabsList>
      </div>
    </Tabs>
  );
}
