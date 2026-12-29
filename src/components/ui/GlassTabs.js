"use client";

import { Tabs } from "@base-ui/react/tabs";
import { LiquiGlass } from "@liqui-design/glass";

const INDICATOR_GLASS = {
  radius: 999,
  blur: 2,
  refraction: 60,
  bezel: 12,
  frost: 0.5,
  dispersion: 0,
};

export default function GlassTabs({ value, onValueChange, items, label = "Filter" }) {
  return (
    <Tabs.Root value={value} onValueChange={onValueChange} className="w-full sm:w-[330px]">
      <Tabs.List
        aria-label={label}
        activateOnFocus
        className="relative isolate flex w-full rounded-full bg-[color-mix(in_srgb,var(--lq-text)_11%,transparent)] p-[3px] shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--lq-text)_12%,transparent),inset_0_0_0_0.5px_var(--lq-rim-lo)]"
      >
        {items.map((item) => (
          <Tabs.Tab
            key={item.value}
            value={item.value}
            className="relative z-1 flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border-none bg-transparent px-2 text-[13px] leading-tight font-semibold whitespace-nowrap text-[var(--lq-text-dim)] outline-none transition-colors duration-200 ease-[var(--ease-ios)] select-none hover:bg-white/30 hover:text-[var(--lq-text)] focus-visible:shadow-[inset_0_0_0_2px_var(--lq-accent)] data-[active]:text-[var(--lq-text)] sm:px-3 sm:text-sm dark:hover:bg-white/10"
          >
            <span>{item.label}</span>
            <span className="text-[11px] font-semibold tabular-nums opacity-70 sm:text-xs">
              {item.count}
            </span>
          </Tabs.Tab>
        ))}
        <Tabs.Indicator
          render={<LiquiGlass {...INDICATOR_GLASS} />}
          className="absolute top-0 left-0 z-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] shadow-[0_4px_12px_rgba(16,46,50,0.16)] transition-[translate] duration-[260ms] ease-[var(--ease-ios)] [translate:var(--active-tab-left)_var(--active-tab-top)] motion-reduce:transition-none motion-reduce:duration-0 dark:shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
        />
      </Tabs.List>
    </Tabs.Root>
  );
}
