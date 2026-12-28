import test from "node:test";
import assert from "node:assert/strict";
import { initialChallenge } from "../src/config/savings.js";
import { loadInitialChallengeWithEntries } from "../src/lib/savings/data.js";

function fakeClient(response) {
  const calls = [];
  const builder = {
    select(columns) {
      calls.push(["select", columns]);
      return builder;
    },
    eq(column, value) {
      calls.push(["eq", column, value]);
      return builder;
    },
    maybeSingle() {
      calls.push(["maybeSingle"]);
      return Promise.resolve(response);
    },
  };
  return {
    client: {
      from(table) {
        calls.push(["from", table]);
        return builder;
      },
    },
    calls,
  };
}

const challengeRow = {
  id: "challenge-1",
  name: "My Savings Challenge",
  currency: "INR",
  currency_exponent: "2",
  timezone: "Asia/Kolkata",
  start_date: "2026-12-27",
  end_date: "2027-12-26",
  minimum_amount_minor: "100",
  increment_minor: "100",
  slot_count: "365",
  revision: "4",
  archived_at: null,
  created_at: "2026-12-28T10:00:00Z",
};

test("combined loader fetches challenge and entries in one embedded query", async () => {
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
    data: { ...challengeRow, savings_entries: entries },
    error: null,
  });

  const result = await loadInitialChallengeWithEntries(client, "user-1");

  assert.equal(calls.filter(([name]) => name === "from").length, 1);
  assert.equal(calls.filter(([name]) => name === "maybeSingle").length, 1);
  const selects = calls.filter(([name]) => name === "select");
  assert.equal(selects.length, 1);
  assert.match(selects[0][1], /savings_entries\(/);
  assert.deepEqual(
    calls.filter(([name]) => name === "eq"),
    [["eq", "user_id", "user-1"], ["eq", "origin_key", initialChallenge.originKey]],
  );

  assert.equal(result.challenge.id, "challenge-1");
  assert.equal("savings_entries" in result.challenge, false);
  assert.equal(result.challenge.currency_exponent, 2);
  assert.equal(result.challenge.slot_count, 365);
  assert.deepEqual(result.entries.map((entry) => entry.slot_number), [1, 3, 2]);
  assert.equal(result.entries[0].amount_minor, 100);
});

test("combined loader returns empty result when no challenge exists", async () => {
  const { client } = fakeClient({ data: null, error: null });
  assert.deepEqual(await loadInitialChallengeWithEntries(client, "user-1"), {
    challenge: null,
    entries: [],
  });
});

test("combined loader tolerates a challenge with no entries and throws query errors", async () => {
  const empty = fakeClient({ data: { ...challengeRow, savings_entries: null }, error: null });
  const result = await loadInitialChallengeWithEntries(empty.client, "user-1");
  assert.equal(result.challenge.id, "challenge-1");
  assert.deepEqual(result.entries, []);

  const failing = fakeClient({ data: null, error: new Error("query failed") });
  await assert.rejects(() => loadInitialChallengeWithEntries(failing.client, "user-1"), /query failed/);
});
