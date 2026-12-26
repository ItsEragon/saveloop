import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config.js";

export function createClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient(url, key);
}
