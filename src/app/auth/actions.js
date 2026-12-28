"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { devEmails, localOrigin } from "@/lib/auth/policy";

export async function signIn() {
  if (process.env.NODE_ENV !== "development") redirect("/");
  if (!devEmails().length) redirect("/login?error=setup");
  let destination = "/login?error=unavailable";
  try {
    const client = await createClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: localOrigin + "/auth/callback",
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
  if (process.env.NODE_ENV !== "development") redirect("/");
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
