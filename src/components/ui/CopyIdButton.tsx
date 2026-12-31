"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";

export default function CopyIdButton({ value }: { value: string | null | undefined }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => window.clearTimeout(timerRef.current ?? undefined), []);

  async function handleCopy() {
    try {
      if (!navigator.clipboard?.writeText) {
        setStatus("failed");
        return;
      }
      if (!value) {
        setStatus("failed");
        return;
      }
      await navigator.clipboard.writeText(value);
      setStatus("copied");
      window.clearTimeout(timerRef.current ?? undefined);
      timerRef.current = window.setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="mt-4">
      <Button type="button" onClick={handleCopy}>
        {status === "copied" ? "Copied" : "Copy account ID"}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {status === "copied" ? "Account ID copied" : ""}
      </span>
      {status === "failed" ? (
        <p role="alert" className="mt-2 text-xs font-medium text-red-700 dark:text-red-300">
          Couldn&apos;t copy. Select the ID and copy it manually.
        </p>
      ) : null}
    </div>
  );
}
