"use client";

import { useCallback, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import GlassSurface from "./GlassSurface";

export function useGlassDialog(onClose) {
  const [open, setOpen] = useState(true);
  const handleOpenChange = useCallback((next) => setOpen(next), []);
  const handleOpenChangeComplete = useCallback(
    (next) => {
      if (!next) onClose?.();
    },
    [onClose],
  );
  return { open, setOpen, onOpenChange: handleOpenChange, onOpenChangeComplete: handleOpenChangeComplete };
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
}) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
      disablePointerDismissal={disablePointerDismissal}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="glass-dialog-backdrop fixed inset-0 z-40 bg-deep-teal/40 dark:bg-black/55" />
        <Dialog.Popup
          aria-labelledby={labelledBy}
          className={`glass-dialog border-0 bg-transparent p-0 text-deep-teal shadow-none outline-none dark:text-white ${className}`}
        >
          <GlassSurface elevated className="w-full" contentClassName={contentClassName}>
            {children}
          </GlassSurface>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
