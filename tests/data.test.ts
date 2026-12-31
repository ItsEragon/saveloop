import test from "node:test";
import assert from "node:assert/strict";
import {
  loadActiveChallengeWithEntries,
  loadChallengesWithEntries,
} from "../src/lib/savings/data.js";

function fakeClient(responses: Record<string, any>): any {
  const calls: any[] = [];
  function builder(table) {
    const builderApi = {
      select(columns) {
        calls.push([table, "select", columns]);
        return builderApi;
      },
      eq(column, value) {
        calls.push([table, "eq", column, value]);
        return builderApi;
      },
      order(column, options) {
        calls.push([table, "order", column, options]);
        return builderApi;
      },
      maybeSingle() {
        calls.push([table, "maybeSingle"]);
        const response = responses[table];
        return Promise.resolve(
          Array.isArray(response) ? response.shift() : response,
        );
      },
      then(resolve, reject) {
        const response = responses[table];
        return Promise.resolve(
          Array.isArray(response) ? response.shift() : response,
        ).then(resolve, reject);
      },
    };
    return builderApi;
  }
  return {
    client: {
      from(table) {
        return builder(table);
      },
    },
    calls,
  };
}

const challengeRow = {
  id: "challenge-1",
  name: "30-Day Savings Challenge",
  template_key: "starter_30",
  template_version: "1",
  currency: "INR",
  currency_exponent: "2",
  timezone: "Asia/Kolkata",
  start_date: "2026-12-27",
  end_date: "2027-01-25",
  minimum_amount_minor: "100",
  increment_minor: "100",
  slot_count: "30",
  origin_key: "initial",
  revision: "4",
  archived_at: null,
  created_at: "2026-12-28T10:00:00Z",
};

const profileRow = {
  id: "user-1",
  display_name: "Asha",
  preferred_currency: "INR",
  timezone: "Asia/Kolkata",
  locale: "en-IN",
  active_challenge_id: "challenge-1",
};

test("active loader fetches the profile selection then challenge and entries", async () => {
  const entries = [
    {
      id: "a",
      challenge_id: "challenge-1",
      slot_number: "3",
      amount_minor: "300",
      saved_on: "2026-12-29",
      created_at: "2026-12-29T10:00:00Z",
    },
    {
      id: "c",
      challenge_id: "challenge-1",
      slot_number: "2",
      amount_minor: "200",
      saved_on: "2026-12-28",
      created_at: "2026-12-29T11:00:00Z",
    },
    {
      id: "b",
      challenge_id: "challenge-1",
      slot_number: "1",
      amount_minor: "100",
      saved_on: "2026-12-29",
      created_at: "2026-12-29T10:00:00Z",
    },
  ];
  const { client, calls } = fakeClient({
    profiles: { data: profileRow, error: null },
    challenges: { data: { ...challengeRow, savings_entries: entries }, error: null },
  });

  const result = await loadActiveChallengeWithEntries(client, "user-1");

  assert.equal(calls.filter(([, name]) => name === "maybeSingle").length, 2);
  assert.deepEqual(
    calls.filter(([table, name]) => table === "challenges" && name === "eq"),
    [
      ["challenges", "eq", "user_id", "user-1"],
      ["challenges", "eq", "id", "challenge-1"],
    ],
  );
  assert.equal(result.challenge!.id, "challenge-1");
  assert.equal("savings_entries" in result.challenge!, false);
  assert.equal(result.challenge!.template_key, "starter_30");
  assert.equal(result.challenge!.slot_count, 30);
  assert.deepEqual(result.entries.map((entry) => entry.slot_number), [1, 3, 2]);
  assert.equal(result.entries[0].amount_minor, 100);
});

test("active loader returns empty when no active challenge is set", async () => {
  const { client } = fakeClient({
    profiles: { data: { ...profileRow, active_challenge_id: null }, error: null },
  });
  assert.deepEqual(await loadActiveChallengeWithEntries(client, "user-1"), {
    challenge: null,
    entries: [],
  });
});

test("active loader tolerates no entries and throws query errors", async () => {
  const empty = fakeClient({
    profiles: { data: profileRow, error: null },
    challenges: { data: { ...challengeRow, savings_entries: null }, error: null },
  });
  const result = await loadActiveChallengeWithEntries(empty.client, "user-1");
  assert.equal(result.challenge!.id, "challenge-1");
  assert.deepEqual(result.entries, []);

  const failing = fakeClient({
    profiles: { data: profileRow, error: null },
    challenges: { data: null, error: new Error("query failed") },
  });
  await assert.rejects(() => loadActiveChallengeWithEntries(failing.client, "user-1"), /query failed/);
});

test("challenge list loader returns every challenge with its entries", async () => {
  const { client, calls } = fakeClient({
    challenges: {
      data: [
        { ...challengeRow, savings_entries: [] },
        {
          ...challengeRow,
          id: "challenge-2",
          name: "90-Day Savings Challenge",
          template_key: "stretch_90",
          slot_count: "90",
          origin_key: null,
          savings_entries: [{ id: "e", challenge_id: "challenge-2", slot_number: "1", amount_minor: "100", saved_on: "2026-12-29", created_at: "2026-12-29T10:00:00Z" }],
        },
      ],
      error: null,
    },
  });
  const list = await loadChallengesWithEntries(client, "user-1");
  assert.equal(list.length, 2);
  assert.equal(list[1].challenge!.slot_count, 90);
  assert.equal(list[1].entries.length, 1);
  assert.ok(calls.some(([, name]) => name === "order"));
});
