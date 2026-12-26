import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config.js";

// Use in Route Handlers or Server Actions where session cookies are writable.
export async function createClient() {
  const { url, key } = getSupabaseConfig();
  const store = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        for (const { name, value, options } of values) {
          store.set(name, value, options);
        }
      },
    },
  });
}
