"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActionAccess } from "@/lib/auth/session";
import { normalizeDisplayName } from "@/lib/savings/account";
import { MAX_BACKUP_BYTES, parseBackupText } from "@/lib/savings/backup";
import type { ActionState } from "@/lib/types";

type RpcError = { code?: string; status?: number };

function rpcFailureMessage(error: RpcError | null | undefined, fallback: string): string {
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
  revalidatePath("/challenges");
  revalidatePath("/history");
  revalidatePath("/reports");
  revalidatePath("/settings");
  revalidatePath("/setup");
}

export async function restoreBackupAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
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

export async function updateDisplayNameAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const { client } = await requireActionAccess();
  const raw = formData.get("displayName");
  if (typeof raw !== "string") {
    return { ok: false, status: "invalid", message: "Enter a display name of 80 characters or fewer." };
  }
  const trimmed = raw.replace(/\s+/g, " ").trim();
  if (trimmed.length > 80) {
    return { ok: false, status: "invalid", message: "Use 80 characters or fewer for your display name." };
  }
  const displayName = normalizeDisplayName(trimmed);

  let result;
  try {
    result = await client.rpc("update_profile_display_name", { p_display_name: displayName });
  } catch {
    return {
      ok: false,
      status: "error",
      message: "We could not reach SaveLoop. Your display name was not changed. Try again.",
    };
  }
  if (result.error) {
    if ((result.error as RpcError).code === "42501" || (result.error as RpcError).status === 401) redirect("/pending");
    if ((result.error as RpcError).code === "22023" || (result.error as RpcError).code === "22P02") {
      return { ok: false, status: "invalid", message: "Use 80 characters or fewer for your display name." };
    }
    return {
      ok: false,
      status: "error",
      message: "We could not save your display name. Nothing was changed. Try again.",
    };
  }
  if (result.data?.status !== "updated") {
    return {
      ok: false,
      status: "error",
      message: "We could not save your display name. Nothing was changed. Try again.",
    };
  }

  revalidatePath("/");
  revalidatePath("/settings");
  return {
    ok: true,
    status: "saved",
    message: "Display name saved.",
    displayName: result.data.display_name ?? "",
  };
}

export async function updatePreferencesAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const { client } = await requireActionAccess();
  const currency = typeof formData.get("currency") === "string" ? formData.get("currency") : "";
  const timezone = typeof formData.get("timezone") === "string" ? formData.get("timezone") : "";
  if (!currency || !timezone) {
    return { ok: false, status: "error", message: "Choose a currency and time zone. Nothing was changed." };
  }

  let result;
  try {
    result = await client.rpc("update_profile_preferences", {
      p_currency: currency,
      p_timezone: timezone,
    });
  } catch {
    return {
      ok: false,
      status: "error",
      message: "We could not reach SaveLoop. Your defaults were not changed. Try again.",
    };
  }
  if (result.error) {
    if ((result.error as RpcError).code === "42501" || (result.error as RpcError).status === 401) redirect("/pending");
    if ((result.error as RpcError).code === "22023" || (result.error as RpcError).code === "22P02") {
      return { ok: false, status: "error", message: "Choose a supported currency and time zone." };
    }
    return {
      ok: false,
      status: "error",
      message: "We could not save your defaults. Nothing was changed. Try again.",
    };
  }
  if (result.data?.status !== "updated") {
    return {
      ok: false,
      status: "error",
      message: "We could not save your defaults. Nothing was changed. Try again.",
    };
  }

  revalidatePath("/");
  revalidatePath("/settings");
  revalidatePath("/setup");
  revalidatePath("/challenges/new");
  return { ok: true, status: "saved", message: "Defaults saved for new challenges." };
}

export async function requestAccountDeletionAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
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

export async function keepAccountAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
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
