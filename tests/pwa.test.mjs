import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import manifest from "../src/app/manifest.js";

test("web app manifest exposes stable installable metadata and icons", () => {
  const appManifest = manifest();

  assert.equal(appManifest.id, "/");
  assert.equal(appManifest.name, "SaveLoop");
  assert.equal(appManifest.short_name, "SaveLoop");
  assert.equal(appManifest.start_url, "/");
  assert.equal(appManifest.scope, "/");
  assert.equal(appManifest.display, "standalone");
  assert.equal(appManifest.theme_color, "#102e32");
  assert.equal(appManifest.background_color, "#102e32");

  for (const size of ["192x192", "512x512"]) {
    assert.ok(appManifest.icons.some((icon) => icon.sizes === size && icon.purpose === "any"));
    assert.ok(appManifest.icons.some((icon) => icon.sizes === size && icon.purpose === "maskable"));
  }
});

test("service worker and offline fallback assets exist with safe cache behavior", () => {
  assert.equal(existsSync("public/sw.js"), true);
  assert.equal(existsSync("public/offline.html"), true);
  assert.equal(existsSync("public/brand/saveloop/logo-on-light.svg"), true);
  assert.equal(existsSync("public/brand/saveloop/logo-on-dark.svg"), true);

  const sw = readFileSync("public/sw.js", "utf8");
  assert.match(sw, /const CACHE_PREFIX = "saveloop-static-"/);
  assert.match(sw, /request\.mode === "navigate"/);
  assert.match(sw, /fetch\(request\)/);
  assert.match(sw, /\/offline\.html/);
  assert.match(sw, /immutable/i);

  const offline = readFileSync("public/offline.html", "utf8");
  assert.match(offline, /You(?:&apos;|')re offline/);
  assert.match(offline, /\/brand\/saveloop\/logo-on-light\.svg/);
  assert.match(offline, /\/brand\/saveloop\/logo-on-dark\.svg/);
});
