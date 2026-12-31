"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import { radii } from "@/config/radius";
import AnchoredPopover from "./AnchoredPopover";
import GlassSurface from "./GlassSurface";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/liqui/field";
import { Input } from "@/components/ui/liqui/input";

export interface SearchableOption {
  value: string;
  label: string;
  keywords?: string;
}

interface SearchableSelectProps {
  id: string;
  name: string;
  label: string;
  value: string;
  options: SearchableOption[];
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
}

function matchRank(option: SearchableOption, query: string): number | null {
  const words = (text: unknown) => String(text ?? "").toLowerCase().split(/[\s,()/]+/).filter(Boolean);
  if (words(option.keywords).some((word) => word.startsWith(query))) return 0;
  if (words(`${option.value} ${option.label}`).some((word) => word.startsWith(query))) return 1;
  if (`${option.label} ${option.value} ${option.keywords ?? ""}`.toLowerCase().includes(query)) return 2;
  return null;
}

export default function SearchableSelect({
  id,
  name,
  label,
  value,
  options,
  onChange,
  error,
  hint,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const selected = options.find((option) => option.value === value) ?? null;
  const selectedLabel = selected?.label ?? value ?? "";
  const filtered = useMemo(() => {
    const needle = (query ?? "").trim().toLowerCase();
    if (!needle) return options;
    return options
      .map((option, index) => ({ option, index, rank: matchRank(option, needle) }))
      .filter((entry) => entry.rank !== null)
      .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0) || a.index - b.index)
      .map((entry) => entry.option);
  }, [options, query]);
  const displayedValue = open && query !== null ? query : selectedLabel;

  const requestClose = useCallback(() => {
    if (!open || closing) return;
    setQuery(null);
    window.clearTimeout(closeTimerRef.current ?? undefined);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      return;
    }
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 150);
  }, [open, closing]);

  useEffect(() => () => window.clearTimeout(closeTimerRef.current ?? undefined), []);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      const target = event.target;
      if (
        target instanceof Node
        && !containerRef.current?.contains(target)
        && !listRef.current?.contains(target)
      ) {
        requestClose();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, requestClose]);

  useEffect(() => {
    if (!open) return;
    document.getElementById(`${id}-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, filtered, id]);

  function openList() {
    window.clearTimeout(closeTimerRef.current ?? undefined);
    setClosing(false);
    if (open) return;
    setOpen(true);
    setQuery(null);
    setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
    requestAnimationFrame(() => inputRef.current?.select());
  }

  function toggleList() {
    if (open && !closing) {
      requestClose();
      return;
    }
    inputRef.current?.focus();
    openList();
  }

  function choose(option: SearchableOption) {
    onChange(option.value);
    requestClose();
    inputRef.current?.blur();
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    let next = event.target.value;
    if (query === null && selectedLabel && next.startsWith(selectedLabel)) {
      next = next.slice(selectedLabel.length);
    }
    setOpen(true);
    setQuery(next);
    setActiveIndex(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      if (filtered.length) setActiveIndex((index) => Math.min(filtered.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      if (filtered.length) setActiveIndex((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter") {
      if (open) {
        event.preventDefault();
        const option = filtered[activeIndex];
        if (option) choose(option);
      }
    } else if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        requestClose();
      }
    } else if (event.key === "Tab") {
      if (open) requestClose();
    }
  }

  return (
    <Field invalid={Boolean(error)} className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div ref={containerRef} className="relative min-w-0">
        <input type="hidden" name={name} value={value} />
        <Input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open && !closing}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={displayedValue}
          onFocus={openList}
          onClick={() => (open ? inputRef.current?.select() : openList())}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          className={
            error
              ? "shadow-[0_0_0_2px_color-mix(in_srgb,var(--lq-danger)_55%,transparent)]"
              : undefined
          }
          inputClassName="text-base leading-6 sm:text-[13px] sm:leading-[18px]"
          end={
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onMouseDown={(event) => event.preventDefault()}
              onClick={toggleList}
              className="flex size-7 cursor-pointer items-center justify-center rounded-compact text-[var(--lq-text-dim)] outline-none transition-colors hover:text-[var(--lq-text)]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className={`size-4 transition-transform duration-200 ease-[var(--ease-ios)] ${open ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          }
        />
        {open ? (
          <AnchoredPopover anchorRef={inputRef} offset={8}>
            <div
              data-open={closing ? "false" : "true"}
              className="popover-panel w-full origin-top"
            >
              <GlassSurface
                radius={radii.inset}
                blur={1}
                refraction={110}
                bezel={22}
                frost={0.62}
                elevated
                className="w-full"
                contentClassName="p-1.5"
              >
                <ul
                  ref={listRef}
                  id={`${id}-listbox`}
                  role="listbox"
                  aria-label={label}
                  className="app-scrollbar max-h-72 w-full overflow-y-auto outline-none"
                >
                  {filtered.length === 0 ? (
                    <li role="presentation" className="px-3 py-3 text-sm text-muted dark:text-muted-dark">
                      No matches. Try a city, region or GMT offset.
                    </li>
                  ) : (
                    filtered.map((option, index) => (
                      <li
                        key={option.value}
                        id={`${id}-option-${index}`}
                        role="option"
                        aria-selected={option.value === value}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => choose(option)}
                        className={`cursor-pointer rounded-compact px-3 py-2 text-sm transition-colors duration-100 ${
                          index === activeIndex ? "bg-jade/10 dark:bg-white/10" : ""
                        } ${option.value === value ? "font-medium text-jade dark:text-mint" : ""}`}
                      >
                        {option.label}
                      </li>
                    ))
                  )}
                </ul>
              </GlassSurface>
            </div>
          </AnchoredPopover>
        ) : null}
      </div>
      {error ? (
        <FieldError id={`${id}-error`} match>{error}</FieldError>
      ) : hint ? (
        <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
      ) : null}
    </Field>
  );
}
