import assert from "node:assert/strict";
import test from "node:test";
import { advance, createRoom, newRun, readSource, resolveTriage, sign } from "../dist/game.mjs";
import { beginInvestigation, packRun, recordDeparture, signedCase, unpackRun } from "../dist/fmv/campaign-state.mjs";

function openingRun(choices, verified = []) {
  const run = newRun(0, 12345);
  const records = choices.map((choice, index) => {
    if (index) advance(run);
    const room = createRoom(run);
    for (const source of room.file.sources.keys()) readSource(room, source, { chargeReview: false });
    if (room.file.workflow === "triage") assert.ok(resolveTriage(room, 0));
    assert.ok(sign(room, choice));
    return signedCase(room, verified.includes(index));
  });
  return { run, records };
}

test("the first investigation can follow any of the three eligible opening contacts", () => {
  for (const [choices, verified, expected] of [
    [[1, 2, 2, 1, 1], [0], "maintenance"],
    [[2, 1, 2, 1, 1], [1], "inventory"],
    [[2, 2, 0, 1, 1], [], "dispatch"],
  ]) {
    const { records } = openingRun(choices, verified);
    const state = beginInvestigation(records);
    assert.equal(state.departures.length, 1);
    assert.equal(state.departures[0].id, expected);
    assert.equal(state.departures[0].decision, records.find(record => record.id === expected).decision);
  }
});

test("ordinary work can cause a departure and retains the exact duty the player demonstrated", () => {
  const { records } = openingRun([2, 2, 2, 2, 2]);
  const [departure] = beginInvestigation(records).departures;
  assert.equal(departure.id, "maintenance");
  assert.equal(departure.learned, "vendor renewal routing");
});

test("later checkpoints leave recorded departures stable across saves and lead order", () => {
  const { records } = openingRun([1, 1, 0, 0, 0], [0, 1]);
  const state = beginInvestigation(records);
  const second = recordDeparture(state, records, "second");
  assert.notEqual(second.id, state.departures[0].id);
  assert.notEqual(second.reference, state.departures[0].reference);

  const resumed = JSON.parse(JSON.stringify(state));
  resumed.marks = { "hr-second": true, ["read-" + second.reference]: true };
  assert.deepEqual(recordDeparture(resumed, records, "second"), second);
  assert.equal(resumed.departures.length, 2);
  assert.ok(recordDeparture(resumed, records, "audit"));
  assert.equal(new Set(resumed.departures.map(item => item.id)).size, 3);
});

test("save serialization preserves financial and case state without creating a room", () => {
  const { run } = openingRun([0, 0, 0, 0, 0]);
  run.discoveries.set("staffing", ["payroll"]);
  const saved = JSON.parse(JSON.stringify(packRun(run)));
  const restored = unpackRun(saved);
  assert.deepEqual(restored, run);
  assert.equal(restored.price, saved.price);
  assert.deepEqual(restored.memos, saved.memos);
});
