"use client";

import { useCallback, useState, type ComponentProps, type ReactNode } from "react";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogFooter,
} from "@/components/liquid-glass/glass-dialog";
import { cn } from "@/lib/utils";

/** Dialog panes are containers: pressing empty pane space must not light the glass. */
export const DIALOG_SURFACE_OPTICS = { pointerLight: false, cursorLight: false };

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

type AppDialogCloseProps = ComponentProps<typeof GlassDialogClose>;

/** Dialog action that maps the kit's primary action onto SaveLoop's jade/mint accent. */
export function AppDialogClose({ variant = "quiet", className, ...rest }: AppDialogCloseProps) {
  return (
    <GlassDialogClose
      variant={variant}
      className={cn(
        "app-dialog-action px-2! text-sm! whitespace-normal! sm:px-4! sm:text-[15px]!",
        variant === "solid" && "app-dialog-solid",
        className,
      )}
      {...rest}
    />
  );
}

/** Dialog action row: two actions always share one row; three stack. */
export function AppDialogFooter({
  className,
  children,
  stack,
  ...rest
}: ComponentProps<typeof GlassDialogFooter>) {
  const count = Array.isArray(children) ? children.flat().filter(Boolean).length : 1;
  return (
    <GlassDialogFooter
      stack={stack ?? count > 2}
      className={cn("flex-nowrap! [&>*]:min-w-0", className)}
      {...rest}
    >
      {children}
    </GlassDialogFooter>
  );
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
      <GlassDialogContent className="rounded-[24px]!" optics={DIALOG_SURFACE_OPTICS}>
        {children}
      </GlassDialogContent>
    </GlassDialog>
  );
}
