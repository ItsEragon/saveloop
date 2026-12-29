"use client";

import { useEffect, useRef, useState } from "react";
import GlassPill from "@/components/ui/GlassPill";
import { glassPillButtonClass } from "@/components/ui/glassStyles";

export default function CopyIdButton({ value }) {
  const [status, setStatus] = useState("idle");
  const timerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  async function handleCopy() {
    try {
      if (!navigator.clipboard?.writeText) {
        setStatus("failed");
        return;
      }
      await navigator.clipboard.writeText(value);
      setStatus("copied");
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="mt-4">
      <GlassPill>
        <button type="button" onClick={handleCopy} className={glassPillButtonClass}>
          {status === "copied" ? "Copied" : "Copy account ID"}
        </button>
      </GlassPill>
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
