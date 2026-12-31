import test from "node:test";
import assert from "node:assert/strict";
import { getAppOrigin, isAuthEnabled } from "../src/lib/auth/config.js";

function withEnv(values: Record<string, string | undefined>, run: () => void) {
  const previous: Record<string, string | undefined> = {};
  for (const key of Object.keys(values)) {
    previous[key] = process.env[key];
    if (values[key] === undefined) delete process.env[key];
    else process.env[key] = values[key];
  }
  try {
    return run();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("authenticated routes require the explicit true flag", () => {
  for (const [value, expected] of [
    [undefined, false],
    ["", false],
    ["1", false],
    ["TRUE", false],
    ["true", true],
  ] as Array<[string | undefined, boolean]>) {
    withEnv({ SAVELOOP_AUTH_ENABLED: value }, () => {
      assert.equal(isAuthEnabled(), expected);
    });
  }
});

test("app origin accepts HTTPS and local loopback HTTP only", () => {
  withEnv({ SAVELOOP_APP_ORIGIN: undefined }, () => assert.equal(getAppOrigin(), null));
  withEnv({ SAVELOOP_APP_ORIGIN: "https://saveloop.example/" }, () => {
    assert.equal(getAppOrigin(), "https://saveloop.example");
  });
  withEnv({ SAVELOOP_APP_ORIGIN: "http://localhost:3000" }, () => {
    assert.equal(getAppOrigin(), "http://localhost:3000");
  });
  withEnv({ SAVELOOP_APP_ORIGIN: "http://127.0.0.1:3000" }, () => {
    assert.equal(getAppOrigin(), "http://127.0.0.1:3000");
  });
  for (const value of [
    "http://saveloop.example",
    "https://user:pass@saveloop.example",
    "https://saveloop.example/app",
    "https://saveloop.example/?x=1",
    "https://saveloop.example/#frag",
    "not a url",
  ]) {
    withEnv({ SAVELOOP_APP_ORIGIN: value }, () => assert.equal(getAppOrigin(), null));
  }
});
