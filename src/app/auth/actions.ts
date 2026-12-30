"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppOrigin, isAuthEnabled } from "@/lib/auth/config";

export async function signIn() {
  if (!isAuthEnabled()) redirect("/");
  const origin = getAppOrigin();
  if (!origin) redirect("/login?error=setup");
  let destination = "/login?error=unavailable";
  try {
    const client = await createClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: origin + "/auth/callback",
        queryParams: { prompt: "select_account" },
      },
    });
    if (!error && data.url) destination = data.url;
  } catch {
    redirect("/login?error=unavailable");
  }
  redirect(destination);
}

export async function signOut() {
  if (!isAuthEnabled()) redirect("/");
  let failed;
  const start = performance.now();
  try {
    const client = await createClient();
    const { error } = await client.auth.signOut({ scope: "local" });
    failed = Boolean(error);
  } catch {
    failed = true;
  } finally {
    const elapsed = Math.round(performance.now() - start);
    console.info(`[auth] Supabase sign-out took ${elapsed} ms`);
  }
  redirect(failed ? "/login?error=logout" : "/login");
}
