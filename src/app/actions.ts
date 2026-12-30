"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { createActionClient, requireActionAccess } from "@/lib/auth/session";
import type { ActionState } from "@/lib/types";

type RpcError = { code?: string; status?: number };
import { getChallengeTemplate } from "@/config/challenges";
import { initialChallenge } from "@/config/savings";
import { formatSavedDate } from "@/lib/savings/dates";
import { localeForCurrency } from "@/lib/savings/currency";
import {
  isUuid,
  parseIntegerField,
  validateChallengeSetup,
} from "@/lib/validation/challenge";

function revalidateSavings() {
  revalidatePath("/");
  revalidatePath("/challenges");
  revalidatePath("/history");
  revalidatePath("/reports");
  revalidatePath("/settings");
  revalidatePath("/setup");
}

// Keep cache invalidation out of the action response so the save/undo dialog closes immediately.
function revalidateSavingsAfterResponse() {
  after(() => {
    revalidatePath("/");
    revalidatePath("/challenges");
    revalidatePath("/history");
    revalidatePath("/reports");
  });
}

function rpcErrorMessage(error: RpcError | null | undefined, fallback: string): string {
  if (error?.code === "23514") {
    return "Check the time zone and challenge details, then try again.";
  }
  if (error?.code === "22023" || error?.code === "22P02") {
    return "Some details were not valid. Check them and try again.";
  }
  return fallback;
}

export async function createChallengeAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const { client } = await requireActionAccess();
  const templateKey = String(formData.get("templateKey") ?? "");
  const template = getChallengeTemplate(templateKey);
  const validation = validateChallengeSetup({
    name: formData.get("name"),
    currency: formData.get("currency"),
    timezone: formData.get("timezone"),
    startDate: formData.get("startDate"),
  });
  const fieldErrors: Record<string, string> = { ...validation.errors };
  if (!template) fieldErrors.templateKey = "Choose a duration.";
  const values = { ...validation.values, templateKey };
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, status: "invalid", fieldErrors, values };
  }

  const mode = formData.get("mode") === "new" ? "new" : "initial";
  let result;
  try {
    result = await client.rpc("create_challenge", {
      p_name: validation.values.name,
      p_currency: validation.values.currency,
      p_timezone: validation.values.timezone,
      p_start_date: validation.values.startDate,
      p_template_key: templateKey,
      p_origin_key: mode === "initial" ? initialChallenge.originKey : null,
    });
  } catch {
    return {
      ok: false,
      status: "error",
      message: "We could not reach SaveLoop. Nothing was changed. Try again.",
      fieldErrors: {},
      values,
    };
  }

  if (result.error) {
    if ((result.error as RpcError).code === "42501") redirect("/pending");
    if ((result.error as RpcError).code === "54000") {
      return {
        ok: false,
        status: "error",
        message: "You have reached the 50-challenge limit. Archive or delete an empty challenge first.",
        fieldErrors: {},
        values,
      };
    }
    return {
      ok: false,
      status: "error",
      message: rpcErrorMessage(result.error, "We could not create the challenge. Nothing was changed. Try again."),
      fieldErrors: {},
      values,
    };
  }
  if (result.data?.status === "blocked") {
    const availableFrom = typeof result.data.available_from === "string"
      ? formatSavedDate(result.data.available_from, localeForCurrency(validation.values.currency))
      : "after your current challenge ends";
    return {
      ok: false,
      status: "blocked",
      message: `Finish or pass the last day of your current challenge first. You can start a new one on or after ${availableFrom}.`,
      fieldErrors: {},
      values,
    };
  }
  if (!result.data?.id) {
    return {
      ok: false,
      status: "error",
      message: "We could not confirm the challenge. Refresh and try again.",
      fieldErrors: {},
      values,
    };
  }

  revalidateSavings();
  redirect(mode === "new" ? "/challenges" : "/");
}

export async function extendChallengeAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const { client } = await requireActionAccess();
  const challengeId = formData.get("challengeId");
  const expectedRevision = parseIntegerField(formData.get("expectedRevision"), { min: 0 });
  if (!isUuid(challengeId) || expectedRevision === null) {
    return { ok: false, status: "error", close: false, message: "That extension request was not valid. Try again." };
  }

  let result;
  try {
    result = await client.rpc("extend_challenge", {
      p_challenge_id: challengeId,
      p_expected_revision: expectedRevision,
    });
  } catch {
    return {
      ok: false,
      status: "error",
      close: false,
      message: "We could not reach SaveLoop. Nothing was changed. Try again.",
    };
  }
  if (result.error) {
    if ((result.error as RpcError).code === "42501" || (result.error as RpcError).status === 401) redirect("/pending");
    return {
      ok: false,
      status: "error",
      close: false,
      message: rpcErrorMessage(result.error, "We could not extend the challenge. Nothing was changed. Try again."),
    };
  }

  const status = result.data?.status;
  if (status === "extended") {
    revalidateSavings();
    const label = getChallengeTemplate(result.data.template_key)?.label ?? "next challenge";
    return { ok: true, status, close: true, message: `Challenge extended to ${label}.` };
  }
  if (status === "conflict") {
    revalidateSavings();
    return {
      ok: false,
      status,
      close: true,
      message: "This challenge changed on another device. The latest state has been loaded. Try again.",
    };
  }
  if (status === "expired") {
    revalidateSavings();
    return {
      ok: false,
      status,
      close: true,
      message: "This challenge has passed its last day and can no longer be extended. Start a new challenge instead.",
    };
  }
  if (status === "not_extendable") {
    revalidateSavings();
    return {
      ok: false,
      status,
      close: true,
      message: "This challenge is already at the longest length.",
    };
  }
  if (status === "archived") {
    return { ok: false, status, close: true, message: "This challenge is archived and cannot be extended." };
  }
  if (status === "not_found") {
    revalidateSavings();
    return {
      ok: false,
      status,
      close: true,
      message: "That challenge could not be found. The page has been refreshed.",
    };
  }
  return {
    ok: false,
    status: "error",
    close: false,
    message: "We could not extend the challenge. Nothing was changed. Try again.",
  };
}

export async function acknowledgeMilestonesAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const { client } = await requireActionAccess();
  const challengeId = formData.get("challengeId");
  const keys = formData
    .getAll("milestoneKey")
    .filter((key) => typeof key === "string" && key.length > 0);
  if (!isUuid(challengeId) || keys.length === 0 || keys.length > 20) {
    return { ok: false, status: "error", message: "We could not save that milestone update. Try again." };
  }

  let result;
  try {
    result = await client.rpc("acknowledge_milestones", {
      p_challenge_id: challengeId,
      p_milestone_keys: keys,
    });
  } catch {
    return { ok: false, status: "error", message: "We could not save that milestone update. Try again." };
  }
  if (result.error) {
    if ((result.error as RpcError).code === "42501" || (result.error as RpcError).status === 401) redirect("/pending");
    return {
      ok: false,
      status: "error",
      message: rpcErrorMessage(result.error, "We could not save that milestone update. Try again."),
    };
  }
  if (result.data?.status !== "acknowledged") {
    return { ok: false, status: "error", message: "We could not save that milestone update. Try again." };
  }
  return { ok: true, status: "acknowledged", message: "" };
}

export async function setChallengeArchivedAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const { client } = await requireActionAccess();
  const challengeId = formData.get("challengeId");
  const archived = formData.get("archived") === "true";
  const expectedRevision = parseIntegerField(formData.get("expectedRevision"), { min: 0 });
  if (!isUuid(challengeId) || expectedRevision === null) {
    return { ok: false, status: "error", message: "That archive request was not valid. Try again." };
  }

  let result;
  try {
    result = await client.rpc("set_challenge_archived", {
      p_challenge_id: challengeId,
      p_archived: archived,
      p_expected_revision: expectedRevision,
    });
  } catch {
    return {
      ok: false,
      status: "error",
      message: "We could not reach SaveLoop. Nothing was changed. Try again.",
    };
  }
  if (result.error) {
    if ((result.error as RpcError).code === "42501" || (result.error as RpcError).status === 401) redirect("/pending");
    return {
      ok: false,
      status: "error",
      message: rpcErrorMessage(result.error, "We could not update that challenge. Nothing was changed. Try again."),
    };
  }

  const status = result.data?.status;
  if (status === "updated") {
    revalidateSavings();
    return {
      ok: true,
      status,
      message: archived ? "Challenge archived." : "Challenge restored.",
    };
  }
  if (status === "not_completed") {
    revalidateSavings();
    return {
      ok: false,
      status,
      message: "Only completed challenges can be archived.",
    };
  }
  if (status === "conflict") {
    revalidateSavings();
    return {
      ok: false,
      status,
      message: "This challenge changed on another device. The latest state has been loaded. Try again.",
    };
  }
  if (status === "not_found") {
    revalidateSavings();
    return {
      ok: false,
      status,
      message: "That challenge could not be found. Refresh and try again.",
    };
  }
  return {
    ok: false,
    status: "error",
    message: "We could not update that challenge. Nothing was changed. Try again.",
  };
}

export async function setActiveChallengeAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const { client } = await requireActionAccess();
  const challengeId = formData.get("challengeId");
  if (!isUuid(challengeId)) {
    return { ok: false, status: "error", message: "That challenge request was not valid. Try again." };
  }

  let result;
  try {
    result = await client.rpc("set_active_challenge", { p_challenge_id: challengeId });
  } catch {
    return {
      ok: false,
      status: "error",
      message: "We could not reach SaveLoop. Nothing was changed. Try again.",
    };
  }
  if (result.error) {
    if ((result.error as RpcError).code === "42501" || (result.error as RpcError).status === 401) redirect("/pending");
    return {
      ok: false,
      status: "error",
      message: rpcErrorMessage(result.error, "We could not set that challenge as active. Try again."),
    };
  }
  if (result.data?.status !== "updated") {
    return {
      ok: false,
      status: "not_found",
      message: "That challenge could not be found. Refresh and try again.",
    };
  }

  revalidateSavings();
  return {
    ok: true,
    status: "updated",
    message: "Challenge is now active.",
  };
}

export async function recordEntryAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const startedAt = performance.now();
  const client = await createActionClient();
  const challengeId = formData.get("challengeId");
  const slotNumber = parseIntegerField(formData.get("slotNumber"), { min: 1, max: 365 });
  const expectedRevision = parseIntegerField(formData.get("expectedRevision"), { min: 0 });
  if (!isUuid(challengeId) || slotNumber === null || expectedRevision === null) {
    return { ok: false, status: "error", close: false, message: "That slot request was not valid. Try again." };
  }

  let result;
  try {
    result = await client.rpc("record_savings_entry", {
      p_challenge_id: challengeId,
      p_slot_number: slotNumber,
      p_expected_revision: expectedRevision,
    });
  } catch {
    console.info(`[timing] record rpc failed after ${Math.round(performance.now() - startedAt)} ms`);
    return { ok: false, status: "error", close: false, message: "We could not reach SaveLoop. Nothing was saved. Try again." };
  }
  const elapsed = Math.round(performance.now() - startedAt);
  if (result.error) {
    console.info(`[timing] record rpc ${elapsed} ms (error ${(result.error as RpcError).code ?? (result.error as RpcError).status ?? "unknown"})`);
    if ((result.error as RpcError).code === "42501" || (result.error as RpcError).status === 401) redirect("/pending");
    return {
      ok: false,
      status: "error",
      close: false,
      message: rpcErrorMessage(result.error, "We could not confirm that saving. Nothing was saved. Try again."),
    };
  }

  const status = result.data?.status;
  console.info(`[timing] record rpc ${elapsed} ms (${status ?? "unknown"})`);
  if (status === "recorded") {
    revalidateSavingsAfterResponse();
    return { ok: true, status, close: true, message: `Slot ${slotNumber} marked as saved.` };
  }
  if (status === "already_recorded") {
    revalidateSavingsAfterResponse();
    return { ok: true, status, close: true, message: `Slot ${slotNumber} was already saved.` };
  }
  if (status === "conflict") {
    revalidateSavingsAfterResponse();
    return {
      ok: false,
      status,
      close: true,
      message: "This challenge changed on another device. The latest state has been loaded. Check the slot and try again.",
    };
  }
  if (status === "not_started") {
    revalidateSavingsAfterResponse();
    return { ok: false, status, close: true, message: "This challenge has not started yet." };
  }
  if (status === "archived") {
    revalidateSavingsAfterResponse();
    return { ok: false, status, close: true, message: "This challenge is archived, so new savings cannot be recorded." };
  }
  if (status === "not_found") {
    revalidateSavingsAfterResponse();
    return { ok: false, status, close: true, message: "That challenge could not be found. The page has been refreshed." };
  }
  return { ok: false, status: "error", close: false, message: "We could not confirm that saving. Nothing was saved. Try again." };
}

export async function resetChallengeAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const { client } = await requireActionAccess();
  const challengeId = formData.get("challengeId");
  if (!isUuid(challengeId)) {
    return { ok: false, status: "error", message: "That delete request was not valid. Try again." };
  }

  let result;
  try {
    result = await client.rpc("delete_empty_challenge", { p_challenge_id: challengeId });
  } catch {
    return { ok: false, status: "error", message: "We could not reach SaveLoop. Nothing was changed. Try again." };
  }
  if (result.error) {
    if ((result.error as RpcError).code === "42501") redirect("/pending");
    return {
      ok: false,
      status: "error",
      message: rpcErrorMessage(result.error, "We could not delete the empty challenge. Nothing was changed. Try again."),
    };
  }

  const status = result.data?.status;
  if (status === "deleted") {
    revalidateSavings();
    if (result.data.active_challenge_id) redirect("/");
    redirect("/setup");
  }
  if (status === "not_empty") {
    revalidateSavings();
    return {
      ok: false,
      status,
      message: "This challenge already has saved entries and cannot be deleted.",
    };
  }
  if (status === "not_found") {
    revalidateSavings();
    return {
      ok: false,
      status,
      message: "That challenge could not be found. Refresh and try again.",
    };
  }
  return { ok: false, status: "error", message: "We could not delete the empty challenge. Nothing was changed. Try again." };
}

export async function undoEntryAction(previousState: ActionState | undefined, formData: FormData): Promise<ActionState> {
  const startedAt = performance.now();
  const client = await createActionClient();
  const challengeId = formData.get("challengeId");
  const entryId = formData.get("entryId");
  const expectedRevision = parseIntegerField(formData.get("expectedRevision"), { min: 0 });
  if (!isUuid(challengeId) || !isUuid(entryId) || expectedRevision === null) {
    return { ok: false, status: "error", close: false, message: "That undo request was not valid. Try again." };
  }

  let result;
  try {
    result = await client.rpc("undo_savings_entry", {
      p_challenge_id: challengeId,
      p_entry_id: entryId,
      p_expected_revision: expectedRevision,
    });
  } catch {
    console.info(`[timing] undo rpc failed after ${Math.round(performance.now() - startedAt)} ms`);
    return { ok: false, status: "error", close: false, message: "We could not reach SaveLoop. Nothing was changed. Try again." };
  }
  const elapsed = Math.round(performance.now() - startedAt);
  if (result.error) {
    console.info(`[timing] undo rpc ${elapsed} ms (error ${(result.error as RpcError).code ?? (result.error as RpcError).status ?? "unknown"})`);
    if ((result.error as RpcError).code === "42501" || (result.error as RpcError).status === 401) redirect("/pending");
    return {
      ok: false,
      status: "error",
      close: false,
      message: rpcErrorMessage(result.error, "We could not confirm that undo. Nothing was changed. Try again."),
    };
  }

  const status = result.data?.status;
  console.info(`[timing] undo rpc ${elapsed} ms (${status ?? "unknown"})`);
  if (status === "undone") {
    revalidateSavingsAfterResponse();
    return { ok: true, status, close: true, message: `Slot ${result.data.slot_number} undone.` };
  }
  if (status === "already_undone") {
    revalidateSavingsAfterResponse();
    return { ok: true, status, close: true, message: "That saving was already undone." };
  }
  if (status === "conflict") {
    revalidateSavingsAfterResponse();
    return {
      ok: false,
      status,
      close: true,
      message: "This challenge changed on another device. The latest state has been loaded. Check the entry and try again.",
    };
  }
  if (status === "not_found") {
    revalidateSavingsAfterResponse();
    return { ok: false, status, close: true, message: "That entry or challenge could not be found. The page has been refreshed." };
  }
  return { ok: false, status: "error", close: false, message: "We could not confirm that undo. Nothing was changed. Try again." };
}
