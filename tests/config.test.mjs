import assert from "node:assert/strict";
import test from "node:test";
import { getSupabaseConfig } from "../src/lib/supabase/config.js";

test("configuration is checked on demand without disclosing values", (t) => {
  const env = process.env;
  const originalUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  t.after(() => {
    for (const [name, value] of [
      ["NEXT_PUBLIC_SUPABASE_URL", originalUrl],
      ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", originalKey],
    ]) {
      if (value === undefined) delete env[name];
      else env[name] = value;
    }
  });

  delete env.NEXT_PUBLIC_SUPABASE_URL;
  delete env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  assert.throws(getSupabaseConfig, /publishable key/);

  const url = "https://example.invalid";
  const key = "sb_publishable_example";
  env.NEXT_PUBLIC_SUPABASE_URL = url;
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_secret_example";
  assert.throws(getSupabaseConfig, { message: /^Set a valid Supabase project URL and publishable key in .env.local\.$/ });

  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = key;
  assert.deepEqual(getSupabaseConfig(), { url, key });
  env.NEXT_PUBLIC_SUPABASE_URL = "http://example.invalid";
  assert.throws(getSupabaseConfig, /project URL/);
  env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
  assert.equal(getSupabaseConfig().key, key);
});
