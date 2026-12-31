import test from "node:test";
import assert from "node:assert/strict";
import { finishSignIn } from "../src/lib/auth/policy.js";

test("rejects cancelled, missing and ambiguous callbacks before exchange", async () => {
  for (const query of [
    "",
    "code=",
    "code=a&code=b",
    "error=access_denied",
    "error=access_denied&code=a",
  ]) {
    let calls = 0;
    const path = await finishSignIn(new URLSearchParams(query), {
      async exchangeCodeForSession() {
        calls++;
        throw new Error("Unexpected exchange");
      },
    });
    assert.equal(path, query.includes("error") ? "/login?error=cancelled" : "/login?error=callback");
    assert.equal(calls, 0);
  }
});

test("failed exchange or missing session returns to login", async () => {
  for (const result of [
    { error: new Error("expired") },
    { data: { user: {}, session: null } },
  ]) {
    const path = await finishSignIn(new URLSearchParams("code=once"), {
      exchangeCodeForSession: async () => result,
    });
    assert.equal(path, "/login?error=callback");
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
      return { data: { user: {}, session: {} } };
    },
  };
  assert.equal(await finishSignIn(params, auth), "/");
  assert.equal(await finishSignIn(params, auth), "/login?error=callback");
});

test("callback accepts any verified session without signing out", async () => {
  let signedOut = false;
  const path = await finishSignIn(new URLSearchParams("code=once"), {
    async exchangeCodeForSession(code) {
      assert.equal(code, "once");
      return { data: { user: { email: "unapproved@example.invalid" }, session: {} } };
    },
    async signOut() {
      signedOut = true;
      return { error: null };
    },
  });
  assert.equal(path, "/");
  assert.equal(signedOut, false);
});
