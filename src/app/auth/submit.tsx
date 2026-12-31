"use client";

import type { CSSProperties, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import Button from "@/components/ui/Button";

export default function Submit({ children, pendingLabel }: { children: ReactNode; pendingLabel: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="accent"
      fullWidth
      disabled={pending}
      aria-busy={pending}
      glass={{ radius: 22 }}
      className="min-h-11 gap-3 text-sm leading-5 font-semibold"
      style={{ "--lq-h": "44px" } as CSSProperties}
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}
