"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActionAccess } from "@/lib/auth/session";
import { MAX_BACKUP_BYTES, parseBackupText } from "@/lib/savings/backup";

function rpcFailureMessage(error, fallback) {
  if (error?.code === "42501" || error?.status === 401) redirect("/pending");
  if (error?.code === "22023" || error?.code === "22P02") {
    return "This backup file contains invalid data. Nothing was changed.";
  }
  if (error?.code === "23514") {
    return "This backup file contains values that could not be restored. Nothing was changed.";
  }
  if (error?.code === "23505") {
    return "Your account already has a challenge. Restore only works on an empty account.";
  }
  return fallback;
}

function revalidateAccount() {
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/reports");
  revalidatePath("/settings");
  revalidatePath("/setup");
}

export async function restoreBackupAction(previousState, formData) {
  const { client } = await requireActionAccess();
  const file = formData.get("backupFile");
  if (!file || typeof file === "string" || typeof file.text !== "function") {
    return { ok: false, status: "invalid", message: "Choose a SaveLoop backup file." };
  }
  if (typeof file.size === "number" && file.size > MAX_BACKUP_BYTES) {
    return { ok: false, status: "invalid", message: "This backup file is too large." };
  }

  let text;
  try {
    text = await file.text();
  } catch {
    return { ok: false, status: "invalid", message: "We could not read that backup file." };
  }
  const validation = parseBackupText(text);
  if (!validation.valid) {
    return {
      ok: false,
      status: "invalid",
      message: validation.errors[0] ?? "This backup file is not valid.",
    };
  }

  let result;
  try {
    result = await client.rpc("restore_savings_backup", { p_backup: validation.value });
  } catch {
    return {
      ok: false,
      status: "error",
      message: "We could not reach SaveLoop. Nothing was changed. Try again.",
    };
  }
  if (result.error) {
    return {
      ok: false,
      status: "error",
      message: rpcFailureMessage(
        result.error,
        "We could not restore that backup. Nothing was changed. Try again.",
      ),
    };
  }

  const status = result.data?.status;
  if (status === "restored") {
    revalidateAccount();
    redirect("/");
  }
  if (status === "not_empty") {
    return {
      ok: false,
      status: "not_empty",
      message: "Restore only works when your account has no challenge. Nothing was changed.",
    };
  }
  if (status === "conflict") {
    return {
      ok: false,
      status: "conflict",
      message: "Your account changed while restoring. Refresh and try again.",
    };
  }
  return {
    ok: false,
    status: "error",
    message: "We could not restore that backup. Nothing was changed. Try again.",
  };
}

export async function requestAccountDeletionAction(previousState, formData) {
  const { client } = await requireActionAccess();
  if (formData.get("confirm") !== "delete") {
    return { ok: false, status: "error", message: "Confirm account deletion first." };
  }

  let result;
  try {
    result = await client.rpc("request_account_deletion");
  } catch {
    return {
      ok: false,
      status: "error",
      message: "We could not reach SaveLoop. Your account was not changed. Try again.",
    };
  }
  if (result.error) {
    return {
      ok: false,
      status: "error",
      message: rpcFailureMessage(
        result.error,
        "We could not schedule account deletion. Nothing was changed. Try again.",
      ),
    };
  }
  if (result.data?.status !== "scheduled") {
    return {
      ok: false,
      status: "error",
      message: "We could not schedule account deletion. Nothing was changed. Try again.",
    };
  }

  revalidateAccount();
  try {
    await client.auth.signOut({ scope: "local" });
  } catch {
    // The login page redirects an active session back to the dashboard with the deletion notice.
  }
  redirect("/login?error=scheduled");
}

export async function keepAccountAction(previousState, formData) {
  const { client } = await requireActionAccess();
  let result;
  try {
    result = await client.rpc("cancel_account_deletion");
  } catch {
    return {
      ok: false,
      status: "error",
      message: "We could not reach SaveLoop. Your account is still scheduled for deletion. Try again.",
    };
  }
  if (result.error) {
    return {
      ok: false,
      status: "error",
      message: rpcFailureMessage(
        result.error,
        "We could not keep your account. It is still scheduled for deletion. Try again.",
      ),
    };
  }

  const status = result.data?.status;
  if (status === "cancelled" || status === "none") {
    revalidateAccount();
    return { ok: true, status, message: "Your account is kept." };
  }
  return {
    ok: false,
    status: "error",
    message: "We could not keep your account. It is still scheduled for deletion. Try again.",
  };
}
