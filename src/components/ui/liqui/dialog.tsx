"use client";

import type { ReactNode } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";

import { cn } from "@/lib/utils";

export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;

const POPUP_GLASS = {
  elevated: true,
  radius: 24,
  blur: 1,
  refraction: 130,
  bezel: 30,
} satisfies Partial<LiquiGlassProps>;

export function DialogContent({
  children,
  glass,
  className,
  contentClassName,
  ...popupProps
}: BaseDialog.Popup.Props & {
  glass?: Partial<LiquiGlassProps>;
  contentClassName?: string;
}) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className="fixed inset-0 z-200 bg-[var(--lq-scrim)] backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
      <BaseDialog.Popup
        {...popupProps}
        className={cn(
          "fixed top-1/2 left-1/2 z-201 w-108 max-w-[calc(100vw-2rem)] -translate-1/2 outline-none",
          "transition-[translate,scale,opacity] duration-200 ease-[cubic-bezier(0.2,1.05,0.3,1)]",
          "data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 motion-reduce:transition-none",
          className,
        )}
        render={<LiquiGlass {...POPUP_GLASS} {...glass} />}
      >
        <div className={contentClassName ?? "px-6 pt-[22px] pb-[18px]"}>{children}</div>
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

export function DialogTitle({ className, ...props }: BaseDialog.Title.Props) {
  return (
    <BaseDialog.Title
      {...props}
      className={cn("text-base font-bold tracking-[-0.01em] text-[var(--lq-text)]", className)}
    />
  );
}

export function DialogDescription({ className, ...props }: BaseDialog.Description.Props) {
  return (
    <BaseDialog.Description
      {...props}
      className={cn("mt-2 text-[13px] leading-[1.55] text-[var(--lq-text-dim)]", className)}
    />
  );
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="mt-5 flex justify-end gap-2.5">{children}</div>;
}
