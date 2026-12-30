"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AnchoredPopover from "./AnchoredPopover";
import {
  describedBy,
  fieldBaseClass,
  fieldErrorClass,
} from "./fields";

function matchRank(option, query) {
  const words = (text) => String(text ?? "").toLowerCase().split(/[\s,()/]+/).filter(Boolean);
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
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const closeTimerRef = useRef(null);

  const selected = options.find((option) => option.value === value) ?? null;
  const selectedLabel = selected?.label ?? value ?? "";
  const filtered = useMemo(() => {
    const needle = (query ?? "").trim().toLowerCase();
    if (!needle) return options;
    return options
      .map((option, index) => ({ option, index, rank: matchRank(option, needle) }))
      .filter((entry) => entry.rank !== null)
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .map((entry) => entry.option);
  }, [options, query]);
  const displayedValue = open && query !== null ? query : selectedLabel;

  const requestClose = useCallback(() => {
    if (!open || closing) return;
    setQuery(null);
    clearTimeout(closeTimerRef.current);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      return;
    }
    setClosing(true);
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 150);
  }, [open, closing]);

  useEffect(() => () => clearTimeout(closeTimerRef.current), []);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (
        !containerRef.current?.contains(event.target)
        && !listRef.current?.contains(event.target)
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
    clearTimeout(closeTimerRef.current);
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

  function choose(option) {
    onChange(option.value);
    requestClose();
    inputRef.current?.blur();
  }

  function handleChange(event) {
    let next = event.target.value;
    if (query === null && selectedLabel && next.startsWith(selectedLabel)) {
      next = next.slice(selectedLabel.length);
    }
    setOpen(true);
    setQuery(next);
    setActiveIndex(0);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) return openList();
      if (filtered.length) setActiveIndex((index) => Math.min(filtered.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return openList();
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
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
      <div ref={containerRef} className="relative mt-1.5 min-w-0">
        <input type="hidden" name={name} value={value} />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open && !closing}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error, hint)}
          autoComplete="off"
          spellCheck={false}
          value={displayedValue}
          onFocus={openList}
          onClick={() => (open ? inputRef.current?.select() : openList())}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          className={`${fieldBaseClass} pr-11 ${error ? fieldErrorClass : ""}`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onMouseDown={(event) => event.preventDefault()}
          onClick={toggleList}
          className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-compact text-deep-teal/60 outline-none transition-colors hover:text-deep-teal dark:text-white/60 dark:hover:text-white"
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
        {open ? (
          <AnchoredPopover anchorRef={inputRef} offset={8}>
            <ul
              ref={listRef}
              id={`${id}-listbox`}
              role="listbox"
              aria-label={label}
              data-open={closing ? "false" : "true"}
              className="app-scrollbar popover-panel max-h-72 w-full origin-top overflow-y-auto rounded-inset border border-deep-teal/10 bg-white p-1.5 shadow-xl dark:border-white/15 dark:bg-deep-teal"
            >
              {filtered.length === 0 ? (
                <li role="presentation" className="px-3 py-3 text-sm opacity-70">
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
                    } ${option.value === value ? "font-bold text-jade dark:text-mint" : ""}`}
                  >
                    {option.label}
                  </li>
                ))
              )}
            </ul>
          </AnchoredPopover>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700 dark:text-red-300">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm opacity-70">{hint}</p>
      ) : null}
    </div>
  );
}
