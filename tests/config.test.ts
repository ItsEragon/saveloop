import assert from "node:assert/strict";
import test from "node:test";
import nextConfig from "../next.config.js";
import { getSupabaseConfig } from "../src/lib/supabase/config.js";

test("configuration is checked on demand without disclosing values", (t) => {
  const env = process.env;
  const originalUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  t.after(() => {
    for (const [name, value] of [
      ["NEXT_PUBLIC_SUPABASE_URL", originalUrl],
      ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", originalKey],
    ] as Array<[string, string | undefined]>) {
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

test("security headers restrict framing, sniffing and external connections", async () => {
  const routes = await nextConfig.headers();
  assert.equal(routes.length, 1);
  assert.equal(routes[0].source, "/:path*");
  const headers = Object.fromEntries(routes[0].headers.map(({ key, value }) => [key, value]));
  assert.equal(headers["X-Content-Type-Options"], "nosniff");
  assert.equal(headers["X-Frame-Options"], "DENY");
  assert.equal(headers["Referrer-Policy"], "strict-origin-when-cross-origin");
  assert.match(headers["Permissions-Policy"], /camera=\(\)/);
  assert.match(headers["Content-Security-Policy"], /default-src 'self'/);
  assert.match(headers["Content-Security-Policy"], /frame-ancestors 'none'/);
  assert.match(headers["Content-Security-Policy"], /object-src 'none'/);
  assert.match(headers["Content-Security-Policy"], /connect-src 'self' https:\/\/\*\.supabase\.co wss:\/\/\*\.supabase\.co/);
  assert.equal(nextConfig.poweredByHeader, false);
});
