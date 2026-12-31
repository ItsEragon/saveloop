"use client";

import type { ReactNode } from "react";
import { AlertDialog, AlertDialogContent } from "@/components/ui/liqui/alert-dialog";

export { useGlassDialog } from "@/components/ui/GlassDialog";

export default function GlassAlertDialog({
  open,
  onOpenChange,
  onOpenChangeComplete,
  children,
}: {
  open: boolean;
  onOpenChange?: (open: boolean, details?: { reason?: string }) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next, details) => {
        if (!next && (details?.reason === "escape-key" || details?.reason === "outside-press")) return;
        onOpenChange?.(next, details);
      }}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <AlertDialogContent>{children}</AlertDialogContent>
    </AlertDialog>
  );
}
