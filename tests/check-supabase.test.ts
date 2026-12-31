import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { checkSupabase } from "../scripts/check-supabase.js";

// Node runs this file in its own process. Never use the developer's settings.
beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.invalid/";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_example";
});

test("requests public Auth settings once without following redirects", async () => {
  let calls = 0;
  const result = await checkSupabase(async (url, options) => {
    calls++;
    assert.equal(url.href, "https://example.invalid/auth/v1/settings");
    assert.equal(options.method ?? "GET", "GET");
    assert.deepEqual(options.headers, { apikey: "sb_publishable_example" });
    assert.equal(options.redirect, "manual");
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json({ external: { google: false } });
  });
  assert.equal(calls, 1);
  assert.equal(result, null);
});

test("invalid configuration prevents any request", async () => {
  let calls = 0;
  for (const [url, key] of [
    ["", ""],
    ["invalid", "sb_publishable_example"],
    ["https://example.invalid", "sb_secret_example"],
  ]) {
    process.env.NEXT_PUBLIC_SUPABASE_URL = url;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = key;
    const failure = await checkSupabase(async () => { calls++; return new Response(); });
    assert.match(failure ?? "", /^Invalid configuration/);
    assert.doesNotMatch(failure ?? "", /example/);
  }
  assert.equal(calls, 0);
});

for (const [status, category] of [
  [401, "Access denied"],
  [403, "Access denied"],
  [302, "Unexpected response"],
  [503, "Unexpected response"],
] as Array<[number, string]>) {
  test(`reports HTTP ${status} without returning the payload`, async () => {
    const failure = await checkSupabase(async () => new Response("private", { status }));
    assert.equal(failure, `${category} (HTTP ${status}).`);
  });
}

test("rejects invalid JSON and missing or malformed provider settings", async () => {
  const invalid = await checkSupabase(async () => new Response("<html>private"));
  assert.equal(invalid, "Invalid JSON (HTTP 200).");
  for (const external of [undefined, null, [], "private", true]) {
    const failure = await checkSupabase(async () => Response.json({ external }));
    assert.equal(failure, "Unexpected Auth settings (HTTP 200).");
  }
});

test("distinguishes timeouts from network errors without exposing details", async () => {
  for (const [name, message] of [
    ["TimeoutError", "Request timed out."],
    ["NetworkError", "Network error."],
  ]) {
    const failure = await checkSupabase(async () => {
      throw new DOMException("private", name);
    });
    assert.equal(failure, message);
  }
});
