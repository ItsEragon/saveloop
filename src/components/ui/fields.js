export const fieldBaseClass = "block min-h-12 w-full min-w-0 max-w-full rounded-2xl border border-deep-teal/15 bg-white px-4 text-base text-deep-teal shadow-sm outline-none transition focus:border-jade focus:ring-3 focus:ring-jade/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-mint dark:focus:ring-mint/20";
export const fieldErrorClass = "border-red-600 focus:border-red-600 focus:ring-red-600/20 dark:border-red-400 dark:focus:border-red-400";

export function describedBy(id, error, hint) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

function FieldMessage({ id, error, hint }) {
  if (error) {
    return <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700 dark:text-red-300">{error}</p>;
  }
  if (hint) {
    return <p id={`${id}-hint`} className="mt-1.5 text-sm opacity-70">{hint}</p>;
  }
  return null;
}

function ChevronIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-deep-teal/60 transition-transform duration-150 dark:text-white/60"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TextField({ id, label, error, hint, className = "", ...props }) {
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

export function DateField({ id, label, error, hint, className = "", ...props }) {
  return (
    <TextField
      id={id}
      label={label}
      type="date"
      error={error}
      hint={hint}
      className={className}
      {...props}
    />
  );
}

export function SelectField({ id, label, error, hint, className = "", children, ...props }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
      <div className="relative mt-1.5">
        <select
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error, hint)}
          className={`${fieldBaseClass} appearance-none pr-10 ${error ? fieldErrorClass : ""} ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronIcon />
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
