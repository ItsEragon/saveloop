"use client";

import type { ReactNode } from "react";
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
      className="gap-3"
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}
