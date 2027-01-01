import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { app } from "../src/config/app.js";

test("public support link uses the configured Telegram URL with safe external attributes", () => {
  assert.equal(app.supportTelegramUrl, "https://t.me/itseragon");
  assert.match(app.supportTelegramUrl, /^https:\/\/t\.me\/[A-Za-z0-9_]+$/);

  const support = readFileSync("src/app/support/page.tsx", "utf8");
  assert.match(support, /href=\{app\.supportTelegramUrl\}/);
  assert.match(support, /target="_blank"/);
  assert.match(support, /rel="noopener noreferrer"/);
  assert.match(support, /does not store those messages/);

  assert.equal(existsSync("src/app/terms/page.tsx"), true);
  assert.equal(existsSync("src/app/privacy/page.tsx"), true);
});

test("login welcome, footer and privacy expose privacy, terms and support links", () => {
  const authScreen = readFileSync("src/app/auth/screen.tsx", "utf8");
  assert.match(authScreen, /Pick a challenge/);
  assert.match(authScreen, /<TemplateBadge /);
  assert.match(authScreen, /<PublicFooterLinks /);
  assert.doesNotMatch(authScreen, /AppFooter/);
  assert.doesNotMatch(authScreen, /Approval needed|CopyIdButton/);
  assert.match(authScreen, /7 \/ 30 saved/);
  assert.match(authScreen, /A manual tracker for money/);
  assert.doesNotMatch(authScreen, /A small first win/);

  const supportPage = readFileSync("src/app/support/page.tsx", "utf8");
  assert.match(supportPage, /Add to Home Screen/);

  const track = readFileSync("src/components/savings/MilestoneTrack.tsx", "utf8");
  assert.match(track, /const LABELS = \[0, 25, 50, 75, 100\]/);

  const welcome = readFileSync("src/components/WelcomeScreen.tsx", "utf8");
  assert.match(welcome, /<AppFooter /);

  const footer = readFileSync("src/components/savings/AppFooter.tsx", "utf8");
  assert.match(footer, /PublicFooterLinks/);
  assert.match(footer, /new Date\(\)\.getFullYear\(\)/);
  assert.match(footer, /Built for calmer saving/);
  assert.match(footer, /©/);
  assert.match(footer, /·/);
  assert.doesNotMatch(footer, /\? <Suspense/);
  assert.doesNotMatch(footer, /Made with/);
  const publicLinks = readFileSync("src/components/ui/PublicFooterLinks.tsx", "utf8");
  assert.match(publicLinks, /href: "\/privacy"/);
  assert.match(publicLinks, /href: "\/terms"/);
  assert.match(publicLinks, /href: "\/support"/);

  const privacy = readFileSync("src/app/privacy/page.tsx", "utf8");
  assert.match(privacy, /Support through Telegram/);
  assert.match(privacy, /AppFooter/);
  assert.match(privacy, /<AppHeader active="public" \/>/);

  const terms = readFileSync("src/app/terms/page.tsx", "utf8");
  assert.match(terms, /does not provide financial/);
  assert.match(terms, /AppFooter/);
  assert.match(terms, /<AppHeader active="public" \/>/);

  const support = readFileSync("src/app/support/page.tsx", "utf8");
  assert.match(support, /AppFooter/);
  assert.match(support, /<AppHeader active="public" \/>/);
});
