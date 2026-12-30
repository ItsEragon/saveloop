import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient as createWritableClient } from "@/lib/supabase/server";
import { isAuthEnabled } from "./config";
import { admissionState } from "./policy";

export type UserMetadata = Record<string, unknown> | null;

export type AuthContext =
  | { state: "setup" | "unavailable" | "anonymous" }
  | {
      state: "signed-in";
      userId: string;
      email: string | null;
      userMetadata: UserMetadata;
      client: SupabaseClient;
    }
  | {
      state: "pending";
      userId: string;
      email: string | null;
      userMetadata: UserMetadata;
      client: SupabaseClient;
    };

export type SignedInContext = Extract<AuthContext, { state: "signed-in" }>;

type ReadAccess =
  | { state: "anonymous" | "unavailable" }
  | { state: "signed-in"; userId: string; email: string | null; userMetadata: UserMetadata }
  | { state: "pending"; userId: string; email: string | null; userMetadata: UserMetadata };

async function readAccess(client: SupabaseClient): Promise<ReadAccess> {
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
  if (state === "unavailable") return { state };
  const base = {
    userId: data.user.id,
    email: data.user.email ?? null,
    userMetadata: data.user.user_metadata ?? null,
  };
  return state === "pending" ? { state: "pending", ...base } : { state: "signed-in", ...base };
}

async function createReadClient(): Promise<SupabaseClient> {
  const { url, key } = getSupabaseConfig();
  const store = await cookies();
  return createServerClient(url, key, {
    // Proxy persists refreshed cookies before Server Components render.
    cookies: { getAll: () => store.getAll(), setAll() {} },
  });
}

// Memoized per request so the header account menu and page share one auth lookup.
export const getAuthContext = cache(async (): Promise<AuthContext> => {
  // Supabase checks expiry against the clock. Never prerender a session.
  await io();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return { state: "setup" };
  }
  try {
    const client = await createReadClient();
    const access = await readAccess(client);
    if (access.state === "signed-in") {
      return { state: "signed-in", userId: access.userId, email: access.email, userMetadata: access.userMetadata, client };
    }
    if (access.state === "pending") {
      return { state: "pending", userId: access.userId, email: access.email, userMetadata: access.userMetadata, client };
    }
    return { state: access.state };
  } catch {
    return { state: "unavailable" };
  }
});

export async function sessionState() {
  const context = await getAuthContext();
  if (context.state === "signed-in" || context.state === "pending") {
    return { state: context.state, userId: context.userId, email: context.email };
  }
  return { state: context.state, userId: undefined, email: undefined };
}

export async function requirePageAccess(): Promise<SignedInContext> {
  const context = await getAuthContext();
  if (context.state === "anonymous") redirect("/login");
  if (context.state === "pending") redirect("/pending");
  if (context.state !== "signed-in") redirect(`/login?error=${context.state}`);
  return context;
}

// Savings RPCs enforce the authenticated role and admission themselves.
export async function createActionClient(): Promise<SupabaseClient> {
  if (!isAuthEnabled()) redirect("/");
  try {
    return await createWritableClient();
  } catch {
    return redirect("/login?error=unavailable");
  }
}

export async function requireActionAccess(): Promise<SignedInContext> {
  if (!isAuthEnabled()) redirect("/");
  let client: SupabaseClient;
  let access: ReadAccess;
  try {
    client = await createWritableClient();
    access = await readAccess(client);
  } catch {
    return redirect("/login?error=unavailable");
  }
  if (access.state === "anonymous") return redirect("/login");
  if (access.state === "pending") return redirect("/pending");
  if (access.state === "signed-in") {
    return { state: "signed-in", userId: access.userId, email: access.email, userMetadata: access.userMetadata, client };
  }
  return redirect(`/login?error=${access.state}`);
}
