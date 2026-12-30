"use client";

import { useCallback, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/liqui/dialog";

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

export default function GlassDialog({
  open,
  onOpenChange,
  onOpenChangeComplete,
  labelledBy,
  children,
  className = "",
  contentClassName = "p-5 sm:p-6",
  disablePointerDismissal = false,
}: {
  open: boolean;
  onOpenChange?: (open: boolean, details?: { reason?: string }) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  labelledBy?: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  disablePointerDismissal?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
      disablePointerDismissal={disablePointerDismissal}
    >
      <DialogContent
        aria-labelledby={labelledBy}
        className={className}
        contentClassName={contentClassName}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}
