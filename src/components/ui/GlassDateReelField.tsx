"use client";

import { useId, useState, useSyncExternalStore } from "react";
import Button from "@/components/ui/Button";
import { AppDialogClose, AppDialogFooter, DIALOG_SURFACE_OPTICS } from "@/components/ui/AppDialog";
import GlassDateReel from "@/components/liquid-glass/glass-date-reel";
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { formatSavedDate } from "@/lib/savings/dates";

const subscribeToClient = () => () => {};
const onClient = () => true;
const onServer = () => false;

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3.5" y="5" width="17" height="16" rx="4" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </svg>
  );
}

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
  const errorId = `${id ?? autoId}-error`;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  // The vendored reel reads `new Date()` while rendering; mount it only on the
  // client so Next's cache-components prerender never evaluates that clock read.
  const mounted = useSyncExternalStore(subscribeToClient, onClient, onServer);
  const display = formatSavedDate(value, locale ?? "en-IN");
  const invalid = Boolean(minDate && draft && draft < minDate);

  function openPicker() {
    setDraft(value);
    setOpen(true);
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span id={`${id ?? autoId}-label`} className="text-sm font-medium text-[var(--lq-text)]">
        {label}
      </span>
      <input type="hidden" name={name} value={value} />
      <Button
        id={id}
        type="button"
        variant="glass"
        fullWidth
        pull={false}
        aria-label={`${label}: ${display}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={error ? errorId : undefined}
        onClick={openPicker}
        className="justify-between! px-5! font-medium!"
      >
        <span>{display}</span>
        <CalendarIcon />
      </Button>
      {error ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent className="rounded-[24px]!" optics={DIALOG_SURFACE_OPTICS}>
          <GlassDialogTitle>{label}</GlassDialogTitle>
          <div className="flex min-w-0 justify-center overflow-x-auto py-1">
            {mounted ? (
              <GlassDateReel
                mode="date"
                value={draft || null}
                min={minDate}
                locale={locale}
                intro
                onValueChange={(next) => {
                  if (next) setDraft(next);
                }}
                className="min-w-0"
              />
            ) : (
              <div aria-hidden="true" className="h-[242px] w-[196px] shrink-0" />
            )}
          </div>
          <AppDialogFooter>
            <AppDialogClose>Cancel</AppDialogClose>
            <AppDialogClose
              variant="solid"
              disabled={invalid}
              onClick={() => {
                if (!invalid) onChange(draft);
              }}
            >
              Done
            </AppDialogClose>
          </AppDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  );
}
