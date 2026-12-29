import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient as createWritableClient } from "@/lib/supabase/server";
import { isAuthEnabled } from "./config";
import { admissionState } from "./policy";

async function readAccess(client) {
  const startedAt = performance.now();
  const [authResult, admission] = await Promise.all([
    client.auth.getUser(),
    client.rpc("is_admitted"),
  ]);
  const { data, error } = authResult;
  if (error) {
    return {
      state: error.name === "AuthSessionMissingError" || error.status === 401 ||
        error.status === 403 ? "anonymous" : "unavailable",
    };
  }
  if (!data.user) return { state: "anonymous" };

  // If the token refreshed while these ran in parallel, retry admission once with the fresh session.
  let state = admissionState(admission);
  let retried = false;
  if (state === "unavailable") {
    retried = true;
    const retry = await client.rpc("is_admitted");
    state = admissionState(retry);
  }
  console.info(`[timing] auth+admission ${Math.round(performance.now() - startedAt)} ms${retried ? " (retried)" : ""}`);
  return {
    state,
    userId: data.user.id,
    email: data.user.email ?? null,
    userMetadata: data.user.user_metadata ?? null,
  };
}

async function createReadClient() {
  const { url, key } = getSupabaseConfig();
  const store = await cookies();
  return createServerClient(url, key, {
    // Proxy persists refreshed cookies before Server Components render.
    cookies: { getAll: () => store.getAll(), setAll() {} },
  });
}

// Memoized per request so the header account menu and page share one auth lookup.
export const getAuthContext = cache(async () => {
  // Supabase checks expiry against the clock. Never prerender a session.
  await io();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return { state: "setup" };
  }
  try {
    const client = await createReadClient();
    const access = await readAccess(client);
    return { ...access, client };
  } catch {
    return { state: "unavailable" };
  }
});

export async function sessionState() {
  const { state, userId, email } = await getAuthContext();
  return { state, userId, email };
}

export async function requirePageAccess() {
  const context = await getAuthContext();
  if (context.state === "anonymous") redirect("/login");
  if (context.state === "pending") redirect("/pending");
  if (context.state !== "signed-in") redirect(`/login?error=${context.state}`);
  return context;
}

// Savings RPCs enforce the authenticated role and admission themselves.
export async function createActionClient() {
  if (!isAuthEnabled()) redirect("/");
  try {
    return await createWritableClient();
  } catch {
    redirect("/login?error=unavailable");
  }
}

export async function requireActionAccess() {
  if (!isAuthEnabled()) redirect("/");
  let client;
  let access;
  try {
    client = await createWritableClient();
    access = await readAccess(client);
  } catch {
    redirect("/login?error=unavailable");
  }
  if (access.state === "anonymous") redirect("/login");
  if (access.state === "pending") redirect("/pending");
  if (access.state !== "signed-in") redirect(`/login?error=${access.state}`);
  return { ...access, client };
}
