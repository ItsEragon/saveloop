"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { createActionClient, requireActionAccess } from "@/lib/auth/session";
import { initialChallenge } from "@/config/savings";
import {
  isUuid,
  parseIntegerField,
  validateChallengeSetup,
} from "@/lib/validation/challenge";

function revalidateSavings() {
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/reports");
}

// Keep cache invalidation out of the action response so the save/undo dialog closes immediately.
function revalidateSavingsAfterResponse() {
  after(() => {
    revalidatePath("/");
    revalidatePath("/history");
    revalidatePath("/reports");
  });
}

function rpcErrorMessage(error, fallback) {
  if (error?.code === "23514") {
    return "Check the time zone and challenge details, then try again.";
  }
  if (error?.code === "22023" || error?.code === "22P02") {
    return "Some details were not valid. Check them and try again.";
  }
  return fallback;
}

export async function createChallengeAction(previousState, formData) {
  const { client } = await requireActionAccess();
  const validation = validateChallengeSetup({
    name: formData.get("name"),
    currency: formData.get("currency"),
    timezone: formData.get("timezone"),
    startDate: formData.get("startDate"),
  });
  if (!validation.valid) {
    return {
      ok: false,
      status: "invalid",
      fieldErrors: validation.errors,
      values: validation.values,
    };
  }

  let result;
  try {
    result = await client.rpc("create_initial_challenge", {
      p_name: validation.values.name,
      p_currency: validation.values.currency,
      p_timezone: validation.values.timezone,
      p_start_date: validation.values.startDate,
      p_origin_key: initialChallenge.originKey,
    });
  } catch {
    return {
      ok: false,
      status: "error",
      message: "We could not reach SaveLoop. Nothing was changed. Try again.",
      fieldErrors: {},
      values: validation.values,
    };
  }

  if (result.error) {
    if (result.error.code === "42501") redirect("/pending");
    return {
      ok: false,
      status: "error",
      message: rpcErrorMessage(result.error, "We could not create the challenge. Nothing was changed. Try again."),
      fieldErrors: {},
      values: validation.values,
    };
  }
  if (!result.data?.id) {
    return {
      ok: false,
      status: "error",
      message: "We could not confirm the challenge. Refresh and try again.",
      fieldErrors: {},
      values: validation.values,
    };
  }

  revalidateSavings();
  redirect("/");
}

export async function recordEntryAction(previousState, formData) {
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
    console.info(`[timing] record rpc ${elapsed} ms (error ${result.error.code ?? result.error.status ?? "unknown"})`);
    if (result.error.code === "42501" || result.error.status === 401) redirect("/pending");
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

export async function resetChallengeAction(previousState, formData) {
  const { client } = await requireActionAccess();
  const challengeId = formData.get("challengeId");
  const expectedRevision = parseIntegerField(formData.get("expectedRevision"), { min: 0 });
  if (!isUuid(challengeId) || expectedRevision === null) {
    return { ok: false, status: "error", message: "That reset request was not valid. Try again." };
  }

  let result;
  try {
    result = await client.rpc("reset_empty_initial_challenge", {
      p_challenge_id: challengeId,
      p_expected_revision: expectedRevision,
    });
  } catch {
    return { ok: false, status: "error", message: "We could not reach SaveLoop. Nothing was changed. Try again." };
  }
  if (result.error) {
    if (result.error.code === "42501") redirect("/pending");
    return {
      ok: false,
      status: "error",
      message: rpcErrorMessage(result.error, "We could not reset the challenge. Nothing was changed. Try again."),
    };
  }

  const status = result.data?.status;
  if (status === "reset") {
    revalidateSavings();
    revalidatePath("/setup");
    redirect("/setup");
  }
  if (status === "conflict") {
    revalidateSavings();
    return {
      ok: false,
      status,
      message: "This challenge changed on another device. Refresh the page and try again.",
    };
  }
  if (status === "not_empty") {
    revalidateSavings();
    return {
      ok: false,
      status,
      message: "This challenge already has saved entries and cannot be reset.",
    };
  }
  if (status === "not_found") {
    revalidateSavings();
    return {
      ok: false,
      status,
      message: "That challenge could not be found or can no longer be reset. Refresh and try again.",
    };
  }
  return { ok: false, status: "error", message: "We could not reset the challenge. Nothing was changed. Try again." };
}

export async function undoEntryAction(previousState, formData) {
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
    console.info(`[timing] undo rpc ${elapsed} ms (error ${result.error.code ?? result.error.status ?? "unknown"})`);
    if (result.error.code === "42501" || result.error.status === 401) redirect("/pending");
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
