import assert from "node:assert/strict";
import test from "node:test";
import { advance, createRoom, newRun, readSource, resolveTriage, sign } from "../dist/game.mjs";
import { beginInvestigation, contacts, loadSave, packRun, recordDeparture, signedCase, unpackRun, writeSave } from "../dist/fmv/campaign-state.mjs";
import { creditsUpdates } from "../dist/fmv/campaign-content.mjs";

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

test("manual saves and autosaves stay separate for campaign and playtest", t => {
  const storage = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  const { run, records } = openingRun([0, 0, 0, 0, 0]);
  const snapshot = { run: packRun(run), records };
  assert.equal(loadSave(), null);
  assert.equal(writeSave({ ...snapshot, notes: "campaign auto" }), true);
  assert.equal(writeSave({ ...snapshot, notes: "campaign manual" }, { manual: true }), true);
  assert.equal(writeSave({ ...snapshot, notes: "legacy playtest" }, { staticMode: true }), true);
  assert.equal(writeSave({ ...snapshot, notes: "playtest manual" }, { playtest: true, manual: true }), true);
  assert.equal(loadSave().notes, "campaign auto");
  assert.equal(loadSave({ manual: true }).notes, "campaign manual");
  assert.equal(loadSave({ playtest: true }).notes, "legacy playtest");
  assert.equal(loadSave({ playtest: true, manual: true }).notes, "playtest manual");
});

test("credits reflect the actual first departure and the rollout choice", () => {
  const { records } = openingRun([2, 1, 2, 1, 1], [1]);
  const state = beginInvestigation(records);
  const second = recordDeparture(state, records, "second");
  const stopped = creditsUpdates("delete", state.departures);
  const continued = creditsUpdates("continue", state.departures);
  assert.deepEqual(stopped.map(card => card.name),
    ["Marlene", "Ken", "Sandra", "Paul", "Rita", "Luis", "Lynn", "Martin", "Elaine", "June"]);
  assert.match(stopped.find(card => card.name === "Ken").update, /^Returned to Apex/);
  assert.match(continued.find(card => card.name === "Ken").update, /^Apex moved the work to Program Services/);
  assert.match(stopped.find(card => card.name === contacts[second.id].name).update, /unsigned/);
  assert.notEqual(stopped.at(-1).update, continued.at(-1).update);
});
