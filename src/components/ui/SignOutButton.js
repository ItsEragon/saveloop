"use client";

import { useFormStatus } from "react-dom";

export default function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="min-h-11 cursor-pointer rounded-full border border-deep-teal/15 bg-white px-4 text-sm font-semibold text-deep-teal transition hover:border-jade hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-jade disabled:cursor-wait disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-mint dark:hover:text-mint dark:focus-visible:outline-mint"
    >
      {pending ? "Signing out..." : "Sign out"}
    </button>
  );
}
