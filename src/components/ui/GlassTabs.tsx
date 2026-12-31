"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { GlassLayer } from "@/components/liquid-glass/glass-layer";
import { Tabs, TabsList, TabsTab } from "@/components/ui/liqui/tabs";
import { useGlassTabsMotion } from "@/components/ui/useGlassTabsMotion";

const GLASS_OPTICS = { pointerLight: false };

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
  /** View-transition types attached to link-mode navigation. */
  transitionTypes?: string[];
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
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const revertTimerRef = useRef<number | null>(null);
  const optimisticTokenRef = useRef(0);
  const [optimistic, setOptimistic] = useState<{ value: string; base: string } | null>(null);
  const [previousValue, setPreviousValue] = useState(value);

  // A changed controlled value is authoritative; drop any pending optimistic pick
  // during render so external navigation/null results win immediately.
  if (value !== previousValue) {
    setPreviousValue(value);
    setOptimistic(null);
  }

  // Keep the pill/active label on the chosen tab immediately while a controlled
  // value or Next link navigation catches up, instead of bouncing back first.
  const displayValue = optimistic && optimistic.base === value ? optimistic.value : value;
  const selectedIndex = useMemo(() => {
    const index = items.findIndex((item) => item.value === displayValue);
    return Math.max(0, index);
  }, [items, displayValue]);

  const markOptimistic = useCallback(
    (next: string) => {
      if (revertTimerRef.current !== null) {
        window.clearTimeout(revertTimerRef.current);
        revertTimerRef.current = null;
      }
      const token = ++optimisticTokenRef.current;
      if (next === value) {
        setOptimistic(null);
        return;
      }
      setOptimistic({ value: next, base: value });
      if (!isLinkMode) {
        // A rejected activation never changes the controlled prop: return to it.
        revertTimerRef.current = window.setTimeout(() => {
          revertTimerRef.current = null;
          if (optimisticTokenRef.current === token) setOptimistic(null);
        }, 900);
      }
    },
    [isLinkMode, value],
  );

  useEffect(
    () => () => {
      if (revertTimerRef.current !== null) window.clearTimeout(revertTimerRef.current);
    },
    [],
  );

  const commitIndex = useCallback(
    (index: number) => {
      const next = items[index]?.value;
      if (next) markOptimistic(next);
    },
    [items, markOptimistic],
  );

  const { gestureRef } = useGlassTabsMotion({
    hostRef,
    pillRef,
    canvasRef,
    selectedIndex,
    count: items.length,
    onCommit: commitIndex,
  });

  const tabClass = `min-h-11 gap-1 ${
    fluid ? "px-1 text-xs sm:px-3 sm:text-sm" : "px-2 text-[13px] sm:px-3 sm:text-sm"
  }`;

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

  return (
    <Tabs
      value={displayValue}
      onValueChange={(next) => {
        // Base UI activates a non-active tab on focus (mouse pointerdown).
        // Hold that change until release so a drag never commits mid-gesture.
        if (gestureRef.current) return;
        const nextValue = String(next);
        markOptimistic(nextValue);
        onValueChange?.(nextValue);
      }}
      className={className || (fluid ? "w-full sm:w-[300px]" : "w-full sm:w-[330px]")}
    >
      <div className="touch-pan-y select-none">
        <TabsList
          ref={hostRef}
          data-glass-host=""
          data-glass-tabs=""
          aria-label={label}
          activateOnFocus={!isLinkMode}
          style={PILL_CORNER_STYLE}
          className="glass-tabs-track"
        >
          <GlassLayer
            surface="hybrid"
            floating
            swell={false}
            flash={0.25}
            slack={{ x: 40, y: 40, fixedWidth: true }}
            optics={GLASS_OPTICS}
          />
          {items.map((item) =>
            item.href ? (
              <TabsTab
                key={item.value}
                value={item.value}
                nativeButton={false}
                render={
                  <Link
                    href={item.href}
                    scroll={linkScroll}
                    draggable={false}
                    transitionTypes={item.transitionTypes}
                  />
                }
                className={tabClass}
              >
                {renderLabel(item)}
              </TabsTab>
            ) : (
              <TabsTab key={item.value} value={item.value} className={tabClass}>
                {renderLabel(item)}
              </TabsTab>
            ),
          )}
          <span
            ref={pillRef}
            aria-hidden="true"
            data-glass-highlight=""
            className="glass-tab-pill pointer-events-none absolute top-0 left-0 z-0 origin-center rounded-full will-change-transform"
            style={{ height: 44, opacity: 0 }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background: "linear-gradient(135deg, var(--lq-tint), var(--lq-tint-deep))",
                opacity: 0.9,
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--lq-rim-hi) 26%, transparent) 0%, transparent 46%, color-mix(in srgb, var(--lq-rim-lo) 28%, transparent) 100%)",
                boxShadow:
                  "inset 0 1px 1px var(--lq-rim-hi), inset 1px 0 1px 0.5px color-mix(in srgb, var(--lq-rim-hi) 60%, transparent), inset -1px -1px 1px var(--lq-rim-lo)",
              }}
            />
          </span>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            data-glass-tabs-canvas=""
            style={{
              position: "absolute",
              zIndex: 30,
              maxWidth: "none",
              pointerEvents: "none",
              width: 0,
              height: 0,
              opacity: 0,
            }}
          />
        </TabsList>
      </div>
    </Tabs>
  );
}
