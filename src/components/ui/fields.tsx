import type { InputHTMLAttributes, ReactNode } from "react";

export const fieldBaseClass = "block min-h-12 w-full min-w-0 max-w-full rounded-inset border border-deep-teal/15 bg-white px-4 text-base text-deep-teal shadow-sm outline-none transition focus:border-jade focus:ring-3 focus:ring-jade/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-mint dark:focus:ring-mint/20";
export const fieldErrorClass = "border-red-600 focus:border-red-600 focus:ring-red-600/20 dark:border-red-400 dark:focus:border-red-400";

export function describedBy(id: string, error?: string | null, hint?: string | null): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

function FieldMessage({ id, error, hint }: { id: string; error?: string | null; hint?: string | null }) {
  if (error) {
    return <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700 dark:text-red-300">{error}</p>;
  }
  if (hint) {
    return <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted dark:text-muted-dark">{hint}</p>;
  }
  return null;
}

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: ReactNode;
  error?: string | null;
  hint?: string | null;
  className?: string;
}

export function TextField({ id, label, error, hint, className = "", ...props }: TextFieldProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        className={`mt-1.5 ${fieldBaseClass} ${error ? fieldErrorClass : ""} ${className}`}
        {...props}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
