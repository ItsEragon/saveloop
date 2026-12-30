"use client";

import Link from "next/link";
import { Tabs, TabsIndicator, TabsList, TabsTab } from "@/components/ui/liqui/tabs";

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

  return (
    <Tabs
      value={value}
      onValueChange={(next) => onValueChange?.(String(next))}
      className={className || (fluid ? "w-full sm:w-[300px]" : "w-full sm:w-[330px]")}
    >
      <TabsList aria-label={label} activateOnFocus={!isLinkMode}>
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
          const tabClass = `min-h-11 gap-1 px-2 text-[13px] sm:px-3 ${
            fluid ? "text-xs sm:text-sm" : "sm:text-sm"
          }`;

          return item.href ? (
            <TabsTab
              key={item.value}
              value={item.value}
              nativeButton={false}
              render={<Link href={item.href} scroll={linkScroll} />}
              className={tabClass}
            >
              {content}
            </TabsTab>
          ) : (
            <TabsTab key={item.value} value={item.value} className={tabClass}>
              {content}
            </TabsTab>
          );
        })}
        <TabsIndicator />
      </TabsList>
    </Tabs>
  );
}
