import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { admitted, devEmails } from "./policy";

export async function sessionState() {
  // Supabase checks expiry against the clock. Never prerender a session.
  await io();
  const emails = devEmails();
  if (!emails.length) return "setup";

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return "setup";
  const store = await cookies();
  try {
    const { url, key } = getSupabaseConfig();
    const client = createServerClient(url, key, {
      // Proxy persists refreshed cookies before Server Components render.
      cookies: { getAll: () => store.getAll(), setAll() {} },
    });
    const { data, error } = await client.auth.getUser();
    if (error) {
      return error.name === "AuthSessionMissingError" || error.status === 401 ||
        error.status === 403 ? "anonymous" : "unavailable";
    }
    if (!data.user) return "anonymous";
    return admitted(data.user, emails) ? "signed-in" : "denied";
  } catch {
    return "unavailable";
  }
}
