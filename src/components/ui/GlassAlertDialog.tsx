"use client";

import { useCallback, useState, type ReactNode } from "react";
import { AlertDialog, AlertDialogContent } from "@/components/ui/liqui/alert-dialog";

export function useGlassDialog(onClose?: () => void) {
  const [open, setOpen] = useState(true);
  const handleOpenChange = useCallback((next: boolean) => setOpen(next), []);
  const handleOpenChangeComplete = useCallback(
    (next: boolean) => {
      if (!next) onClose?.();
    },
    [onClose],
  );
  return {
    open,
    setOpen,
    onOpenChange: handleOpenChange,
    onOpenChangeComplete: handleOpenChangeComplete,
  };
}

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
