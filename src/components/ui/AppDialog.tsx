"use client";

import { useCallback, useState, type ReactNode } from "react";
import { GlassDialog, GlassDialogContent } from "@/components/liquid-glass/glass-dialog";

/** Shared open state for conditionally mounted SaveLoop dialogs. */
export function useAppDialog(onClose?: () => void) {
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

/** SaveLoop's alert dialog shell on the liquid-glass kit's GlassDialog. */
export default function AppAlertDialog({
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
    <GlassDialog
      alert
      open={open}
      onOpenChange={(next, details) => onOpenChange?.(next, details as { reason?: string })}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <GlassDialogContent>{children}</GlassDialogContent>
    </GlassDialog>
  );
}
