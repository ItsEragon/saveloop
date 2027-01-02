"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Select,
  SelectContent,
  SelectInput,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { matchRanges, matchSegments } from "@ui-sdk/react/text-match";
import { cn } from "@/lib/utils";

export interface GlassSelectOption {
  value: string;
  label: string;
  keywords?: string;
  disabled?: boolean;
}

interface GlassSelectFieldProps {
  id?: string;
  name: string;
  label: string;
  value: string;
  options: GlassSelectOption[];
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
  search?: string;
  className?: string;
}

const PAGE = 60;

const found = (text: string, query: string) => (query.trim() ? matchRanges(text, query, "contains") : []);

const matched = (text: string, query: string) => {
  const ranges = found(text, query);
  return ranges.length
    ? matchSegments(text, ranges).map((part, index) =>
        part.match ? part.text : <span key={index} className="opacity-60">{part.text}</span>,
      )
    : text;
};

export default function GlassSelectField({
  id: _id,
  name,
  label,
  value,
  options,
  onChange,
  error,
  hint,
  placeholder,
  search,
  className = "",
}: GlassSelectFieldProps) {
  void _id;
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const filtered = useMemo(() => {
    const typed = query.trim();
    if (!typed) return options;
    return options.filter((option) =>
      found(`${option.label} ${option.keywords ?? ""}`, typed).length > 0,
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return undefined;
    const isInside = (target: EventTarget | null) =>
      target instanceof Element &&
      (target.closest("[data-app-select-panel]") !== null || rootRef.current?.contains(target));
    const closeOutside = (event: Event) => {
      if (!isInside(event.target)) setOpen(false);
    };
    window.addEventListener("scroll", closeOutside, { passive: true, capture: true });
    window.addEventListener("wheel", closeOutside, { passive: true });
    window.addEventListener("touchmove", closeOutside, { passive: true });
    return () => {
      window.removeEventListener("scroll", closeOutside, { capture: true });
      window.removeEventListener("wheel", closeOutside);
      window.removeEventListener("touchmove", closeOutside);
    };
  }, [open]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    setLimit(PAGE);
    if (!next) setQuery("");
  }

  return (
    <div ref={rootRef} className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Select
        value={value || null}
        onValueChange={(next: unknown) => {
          if (next !== null) {
            onChange(String(next));
            handleOpenChange(false);
          }
        }}
        open={open}
        onOpenChange={handleOpenChange}
        {...(search
          ? {
              onQueryChange: (next: string) => {
                setQuery(next);
                setLimit(PAGE);
              },
            }
          : {})}
        placeholder={placeholder ?? "Choose one"}
        name={name}
      >
        <div className="flex w-full min-w-0 flex-col gap-2">
          <SelectLabel className="text-sm font-medium text-neutral-900 dark:text-white">{label}</SelectLabel>
          <SelectTrigger
            data-app-select-trigger=""
            className="flex h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-full border border-deep-teal/10 bg-white/65 pr-4 pl-5 text-left text-[15px] font-medium text-deep-teal outline-none select-none transition-[background-color,border-color,scale] duration-150 ease-[var(--ease-ios)] hover:border-jade/40 hover:bg-white/80 focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:border-mint/40 dark:hover:bg-white/15 dark:focus-visible:outline-mint"
          >
            <SelectValue />
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4 shrink-0 opacity-60"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </SelectTrigger>
        </div>
        <SelectContent
          data-app-select-panel=""
          sideOffset={8}
          collisionPadding={12}
          className="app-select-panel z-[100] rounded-3xl border border-deep-teal/10 bg-[#f4f8f6] p-1.5 text-[15px] text-[#182322] shadow-[0_18px_44px_rgba(24,35,34,0.18),0_2px_8px_rgba(24,35,34,0.06)] outline-none dark:border-white/15 dark:bg-[#122223] dark:text-[#f1f4f3] dark:shadow-[0_24px_56px_rgba(0,0,0,0.4)]"
        >
          {search ? (
            <>
              <div className="flex h-10 items-center gap-2.5 px-3.5">
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4 shrink-0 opacity-60"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-4-4" />
                </svg>
                <SelectInput
                  aria-label={search}
                  placeholder={search}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-full min-w-0 flex-1 bg-transparent text-[16px] font-medium outline-none placeholder:font-normal placeholder:text-current/60 sm:text-[15px]"
                />
              </div>
              <div aria-hidden className="mx-3.5 mb-1 h-px bg-current/10" />
            </>
          ) : null}
          {filtered.length === 0 ? (
            <p role="status" className="px-4 py-6 text-center text-sm opacity-60">
              No results
            </p>
          ) : (
            <SelectList
              className="app-scrollbar max-h-72 overflow-y-auto overscroll-contain rounded-[18px] p-1 outline-none"
              onScroll={(event) => {
                if (limit >= filtered.length) return;
                const el = event.currentTarget;
                if (el.scrollTop + el.clientHeight >= el.scrollHeight - 150) {
                  setLimit((count) => Math.min(filtered.length, count + PAGE));
                }
              }}
            >
              {filtered.slice(0, limit).map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  disabled={option.disabled}
                  className="relative flex h-10 cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 font-medium outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[highlighted]:bg-black/8 dark:data-[highlighted]:bg-white/12 data-[selected]:font-semibold"
                >
                  <span className="min-w-0 truncate">
                    {search ? matched(option.label, query) : option.label}
                  </span>
                  {search ? (
                    <SelectItemIndicator className="shrink-0">
                      <svg
                        aria-hidden
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-4"
                      >
                        <path d="m5 12.5 4.5 4.5L19 7.5" />
                      </svg>
                    </SelectItemIndicator>
                  ) : null}
                </SelectItem>
              ))}
            </SelectList>
          )}
        </SelectContent>
      </Select>
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p className="text-sm leading-relaxed text-muted dark:text-muted-dark">{hint}</p>
      ) : null}
    </div>
  );
}
