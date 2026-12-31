const glassButtonBase =
  "flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-pill font-semibold whitespace-nowrap outline-none transition-colors disabled:cursor-wait disabled:opacity-60";

export const glassPillItemClass = `${glassButtonBase} text-sm text-deep-teal hover:text-jade dark:text-white dark:hover:text-mint`;

export const glassPillButtonClass = `${glassPillItemClass} min-h-11 px-5`;

export const primaryPillButtonClass =
  "flex cursor-pointer items-center justify-center gap-1.5 rounded-pill bg-jade min-h-11 px-5 text-sm font-semibold whitespace-nowrap text-white shadow-sm outline-none transition-[background-color,color,scale] duration-150 ease-[var(--ease-ios)] hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-60 motion-safe:active:scale-[0.98] dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint";

export const quietActionClass =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-pill px-3 text-sm font-semibold text-muted outline-none transition-colors duration-150 hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-60 dark:text-muted-dark dark:hover:text-mint dark:focus-visible:outline-mint";

const dialogButtonBase = `${glassButtonBase} min-h-11 px-5 text-sm sm:w-auto`;

export const dialogGlassButtonClass = `${dialogButtonBase} text-deep-teal hover:text-jade dark:text-white dark:hover:text-mint`;

export const dialogDangerButtonClass = `${dialogButtonBase} text-white hover:text-white`;

export const dialogQuietButtonClass = `${dialogButtonBase} bg-[color-mix(in_srgb,var(--lq-text)_8%,transparent)] text-[var(--lq-text)] hover:bg-[color-mix(in_srgb,var(--lq-highlight)_42%,transparent)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:focus-visible:outline-mint`;

export const dialogDangerSolidButtonClass = `${dialogButtonBase} bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:bg-red-600 dark:hover:bg-red-500 dark:focus-visible:outline-red-400`;

export const dialogPrimaryButtonClass = `${dialogButtonBase} bg-jade text-white shadow-sm transition duration-150 ease-[var(--ease-ios)] hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-70 motion-safe:active:scale-[0.98] dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint`;
