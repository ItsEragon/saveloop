import test from "node:test";
import assert from "node:assert/strict";
import { admitted, devEmails, finishSignIn } from "../src/lib/auth/policy.js";

const emails = ["tester@example.invalid"];
const googleUser = {
  email: "Tester@example.invalid",
  email_confirmed_at: "2026-12-01T00:00:00Z",
  app_metadata: { provider: "google" },
};

test("development admission defaults closed and trims whole addresses", () => {
  const previous = process.env.SAVELOOP_DEV_EMAILS;
  try {
    delete process.env.SAVELOOP_DEV_EMAILS;
    assert.equal(admitted(googleUser, devEmails()), false);
    process.env.SAVELOOP_DEV_EMAILS = " Tester@example.invalid, , second@example.invalid ";
    assert.deepEqual(devEmails(), [...emails, "second@example.invalid"]);
    assert.ok(admitted(googleUser, devEmails()));
  } finally {
    if (previous === undefined) delete process.env.SAVELOOP_DEV_EMAILS;
    else process.env.SAVELOOP_DEV_EMAILS = previous;
  }
});

test("accepts only confirmed Google accounts on the server list", () => {
  for (const change of [
    { email: "other@example.invalid" },
    { email_confirmed_at: null },
    { app_metadata: { provider: "email" }, user_metadata: { provider: "google" } },
  ]) {
    assert.equal(admitted({ ...googleUser, ...change }, emails), false);
  }
  assert.equal(admitted(null, emails), false);
});

test("rejects cancelled, missing and ambiguous callbacks before exchange", async () => {
  for (const query of ["", "code=", "code=a&code=b", "error=access_denied&code=a"]) {
    const path = await finishSignIn(new URLSearchParams(query), {}, emails);
    assert.equal(path, query.includes("error") ? "/login?error=cancelled" : "/login?error=callback");
  }
});

test("single-use callback ignores external next and handles replay", async () => {
  const params = new URLSearchParams("code=once&next=https://example.invalid");
  let used = false;
  const auth = {
    async exchangeCodeForSession(code) {
      assert.equal(code, "once");
      if (used) return { error: new Error("expired") };
      used = true;
      return { data: { user: googleUser, session: {} } };
    },
  };
  assert.equal(await finishSignIn(params, auth, emails), "/app");
  assert.equal(await finishSignIn(params, auth, emails), "/login?error=callback");
});

test("denied sign-in clears the current session and reports logout failures", async () => {
  for (const error of [null, new Error("offline")]) {
    const auth = {
      exchangeCodeForSession: async () => ({ data: { user: googleUser, session: {} } }),
      async signOut(options) {
        assert.deepEqual(options, { scope: "local" });
        return { error };
      },
    };
    const path = await finishSignIn(new URLSearchParams("code=once"), auth, []);
    assert.equal(path, error ? "/login?error=logout" : "/login?error=denied");
  }
});
