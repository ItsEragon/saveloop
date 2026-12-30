"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export default function Submit({ children, pendingLabel }: { children: ReactNode; pendingLabel: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-pill border border-deep-teal/30 bg-white px-5 text-sm font-semibold text-deep-teal shadow-sm transition duration-150 ease-[var(--ease-ios)] hover:bg-mint/10 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade disabled:cursor-wait motion-safe:active:scale-[0.98] dark:hover:bg-mint/80 dark:focus-visible:outline-mint"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
