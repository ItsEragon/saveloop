"use client";

import { useId, useSyncExternalStore } from "react";
import GlassDateReel from "@/components/liquid-glass/glass-date-reel";

const subscribeToClient = () => () => {};
const onClient = () => true;
const onServer = () => false;

interface GlassDateReelFieldProps {
  id?: string;
  name: string;
  label: string;
  value: string;
  minDate?: string;
  locale?: string;
  onChange: (value: string) => void;
  error?: string;
}

export default function GlassDateReelField({
  id,
  name,
  label,
  value,
  minDate,
  locale,
  onChange,
  error,
}: GlassDateReelFieldProps) {
  const autoId = useId();
  const labelId = `${id ?? autoId}-label`;
  // The vendored reel reads `new Date()` while rendering; mount it after hydration so
  // Next's cache-components prerender never evaluates that clock read on the server.
  const mounted = useSyncExternalStore(subscribeToClient, onClient, onServer);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span id={labelId} className="text-sm font-medium text-[var(--lq-text)]">
        {label}
      </span>
      <div className="flex min-w-0 items-center overflow-x-auto">
        {mounted ? (
          <GlassDateReel
            mode="date"
            name={name}
            value={value || null}
            min={minDate}
            locale={locale}
            aria-labelledby={labelId}
            onValueChange={(next) => {
              if (next) onChange(next);
            }}
            className="min-w-0"
          />
        ) : (
          <div aria-hidden="true" className="h-[242px] w-[196px] shrink-0" />
        )}
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
