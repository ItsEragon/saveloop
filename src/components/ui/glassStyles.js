const glassButtonBase =
  "flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-pill font-semibold whitespace-nowrap outline-none transition-colors disabled:cursor-wait disabled:opacity-60";

export const glassPillItemClass = `${glassButtonBase} text-sm text-deep-teal hover:text-jade dark:text-white dark:hover:text-mint`;

export const glassPillButtonClass = `${glassPillItemClass} min-h-11 px-5`;

const dialogButtonBase = `${glassButtonBase} min-h-12 px-3 text-[13px] sm:w-auto sm:px-5 sm:text-sm`;

export const dialogGlassButtonClass = `${dialogButtonBase} text-deep-teal hover:text-jade dark:text-white dark:hover:text-mint`;

export const dialogDangerButtonClass = `${dialogButtonBase} text-white hover:text-white`;

export const dialogPrimaryButtonClass = `${dialogButtonBase} bg-jade text-white shadow-sm transition duration-150 ease-[var(--ease-ios)] hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-70 motion-safe:active:scale-[0.98] dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint`;
