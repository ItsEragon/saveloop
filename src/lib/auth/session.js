import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { admissionState } from "./policy";

export async function sessionState() {
  // Supabase checks expiry against the clock. Never prerender a session.
  await io();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return { state: "setup" };
  }

  const store = await cookies();
  try {
    const { url, key } = getSupabaseConfig();
    const client = createServerClient(url, key, {
      // Proxy persists refreshed cookies before Server Components render.
      cookies: { getAll: () => store.getAll(), setAll() {} },
    });
    const { data, error } = await client.auth.getUser();
    if (error) {
      return {
        state: error.name === "AuthSessionMissingError" || error.status === 401 ||
          error.status === 403 ? "anonymous" : "unavailable",
      };
    }
    if (!data.user) return { state: "anonymous" };

    const admission = await client.rpc("is_admitted");
    return { state: admissionState(admission), userId: data.user.id };
  } catch {
    return { state: "unavailable" };
  }
}
