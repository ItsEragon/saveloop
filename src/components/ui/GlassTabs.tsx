"use client";

import Link from "next/link";
import { Tabs } from "@base-ui/react/tabs";
import { LiquiGlass } from "@liqui-design/glass";
import { radii } from "@/config/radius";

const INDICATOR_GLASS = {
  radius: radii.pill,
  blur: 1,
  refraction: 50,
  bezel: 12,
  frost: 0.46,
  specular: 0.84,
  dispersion: 0,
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
  const tabClass = `relative z-1 flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-pill border-none bg-transparent leading-tight font-semibold whitespace-nowrap text-[var(--lq-text-dim)] outline-none transition-colors duration-200 ease-[var(--ease-ios)] select-none hover:bg-white/30 hover:text-[var(--lq-text)] focus-visible:shadow-[inset_0_0_0_2px_var(--lq-accent)] data-[active]:text-[var(--lq-text)] dark:hover:bg-white/10 ${
    fluid
      ? "gap-1 px-1.5 text-xs sm:px-2 sm:text-sm"
      : "gap-1.5 px-2 text-[13px] sm:px-3 sm:text-sm"
  }`;

  return (
    <Tabs.Root
      value={value}
      onValueChange={(next) => onValueChange?.(String(next))}
      className={className || (fluid ? "w-full sm:w-[300px]" : "w-full sm:w-[330px]")}
    >
      <Tabs.List
        aria-label={label}
        activateOnFocus={!isLinkMode}
        className="relative isolate flex w-full rounded-pill bg-[color-mix(in_srgb,var(--lq-text)_11%,transparent)] p-[3px] shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--lq-text)_12%,transparent),inset_0_0_0_0.5px_var(--lq-rim-lo)]"
      >
        {items.map((item) => {
          const content = (
            <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
              <span>{item.label}</span>
              {item.count !== undefined && item.count !== null ? (
                <span className="text-[11px] font-semibold tabular-nums opacity-70 sm:text-xs">
                  {item.count}
                </span>
              ) : null}
            </span>
          );

          return item.href ? (
            <Tabs.Tab
              key={item.value}
              value={item.value}
              nativeButton={false}
              render={<Link href={item.href} scroll={linkScroll} />}
              className={tabClass}
            >
              {content}
            </Tabs.Tab>
          ) : (
            <Tabs.Tab key={item.value} value={item.value} className={tabClass}>
              {content}
            </Tabs.Tab>
          );
        })}
        <Tabs.Indicator
          render={<LiquiGlass {...INDICATOR_GLASS} />}
          className="absolute top-0 left-0 z-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] shadow-[0_4px_12px_rgba(16,46,50,0.16)] transition-[translate] duration-[260ms] ease-[var(--ease-ios)] [translate:var(--active-tab-left)_var(--active-tab-top)] motion-reduce:transition-none motion-reduce:duration-0 dark:shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
        />
      </Tabs.List>
    </Tabs.Root>
  );
}
