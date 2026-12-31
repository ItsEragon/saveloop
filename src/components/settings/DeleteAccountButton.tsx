"use client";

import { useActionState, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { requestAccountDeletionAction } from "@/app/settings/actions";
import AppAlertDialog, { useAppDialog } from "@/components/ui/AppDialog";
import Button from "@/components/ui/Button";
import {
  GlassDialogClose,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";

const initialState = { ok: false, status: "idle", message: "" };

function DeleteAccountDialog({ onClose }) {
  const [state, formAction, isPending] = useActionState(requestAccountDeletionAction, initialState);
  const dialog = useAppDialog(onClose);
  const open = dialog.open && !state.ok;

  return (
    <AppAlertDialog
      open={open}
      onOpenChange={dialog.onOpenChange}
      onOpenChangeComplete={dialog.onOpenChangeComplete}
    >
      <GlassDialogTitle>Delete your account?</GlassDialogTitle>
      <GlassDialogDescription>
        Your data is not deleted immediately. You have 30 days to sign in again and choose{" "}
        <span className="font-medium text-deep-teal dark:text-white">Keep my account</span>. After 30 days, your account and all saved
        entries are permanently deleted. Download a backup first if you may want to restore it later.
      </GlassDialogDescription>
      {state.message ? (
        <p role="alert" className="mt-4 rounded-inset bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {state.message}
        </p>
      ) : null}
      <form action={formAction}>
        <input type="hidden" name="confirm" value="delete" />
        <GlassDialogFooter>
          <GlassDialogClose>Keep account</GlassDialogClose>
          <GlassDialogClose type="submit" variant="solid" disabled={isPending} aria-busy={isPending}>
            {isPending ? "Scheduling..." : "Delete account"}
          </GlassDialogClose>
        </GlassDialogFooter>
      </form>
    </AppAlertDialog>
  );
}

export default function DeleteAccountButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setOpen(false));
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  return (
    <>
      <Button type="button" variant="danger" onClick={() => setOpen(true)}>
        Delete account
      </Button>
      {open ? <DeleteAccountDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}
