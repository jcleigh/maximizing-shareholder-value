import assert from "node:assert/strict";
import test from "node:test";
import { advance, createRoom, newRun, readSource, resolveTriage, sign } from "../dist/game.mjs";
import { beginInvestigation, contacts, hasManualSaves, loadSave, packRun, recordDeparture, saveSlots, signedCase, unpackRun, writeSave } from "../dist/fmv/campaign-state.mjs";
import { creditsUpdates } from "../dist/fmv/campaign-content.mjs";
import { assets, callLog, matchesCoverage } from "../dist/fmv/maintenance.mjs";
import { inventoryLots, matchesSaleLots, offeredModels } from "../dist/fmv/inventory.mjs";
import { dispatchCircuit, itPortChart, practiceOrder, reassignTags, reliefSchedule } from "../dist/fmv/puzzle-clues.mjs";
import { releaseCartons } from "../dist/fmv/release-checklist.mjs";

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

test("staff from the current assignment enter the layoff pool at a later checkpoint", () => {
  const { records } = openingRun([2, 2, 2, 2, 2]);
  const state = beginInvestigation(records);
  const training = { id: "training", flag: "training-cut", advanced: true };
  const client = { id: "client", flag: "renewal-announced", advanced: true };
  const finance = { id: "numbers", flag: "numbers-both", advanced: true };

  records.push(training);
  assert.notEqual(recordDeparture(state, records, "second").id, training.id);
  records.push(client);
  assert.equal(recordDeparture(state, records, "audit").id, training.id);
  records.push(finance);
  assert.equal(recordDeparture(state, records, "final").id, client.id);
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

function puzzleAnswers(seed) {
  const schedule = reassignTags(assets, seed, "maintenance-assets");
  const lots = reassignTags(inventoryLots, seed, "inventory-bins");
  const overnight = new Set(schedule.filter(([, branch, machine]) =>
    callLog.some(([, site, device, shift]) => site === branch && device === machine && shift === "Overnight")
  ).map(([tag]) => tag));
  const bins = new Set(lots.filter(([, model]) => offeredModels.some(([offered]) => offered === model)).map(([tag]) => tag));
  assert.equal(overnight.size, 6);
  assert.equal(bins.size, 3);
  assert.ok(matchesCoverage(overnight, schedule));
  assert.ok(matchesSaleLots(bins, lots));
  const port = itPortChart(seed).find(([, circuit]) => circuit === dispatchCircuit)[0];
  const relief = reliefSchedule(seed);
  assert.deepEqual(relief.rows.filter(([, calls]) => calls > 10).map(([hour]) => hour), [relief.start, relief.start + 1]);
  const cartons = releaseCartons(seed);
  const release = cartons.filter(carton => carton.manifest === carton.label);
  assert.equal(release.length, 2);
  assert.equal(release.find(carton => carton.reliefHandoff).branch, "Raleigh");
  return [[...overnight], [...bins], port, relief.start, release.map(carton => carton.id), practiceOrder(seed).order];
}

test("seeded clues vary the six puzzles and keep their answers across save and load", () => {
  const variants = Array.from({ length: 16 }, (_, seed) => {
    const run = newRun(0, seed);
    const restored = unpackRun(JSON.parse(JSON.stringify(packRun(run))));
    const answers = puzzleAnswers(run.puzzleSeed);
    assert.deepEqual(answers, puzzleAnswers(restored.puzzleSeed));
    return answers;
  });
  for (const [index] of variants[0].entries()) {
    assert.ok(new Set(variants.map(answers => JSON.stringify(answers[index]))).size > 1);
  }
});

test("saves from before clue shuffling keep their original puzzle answers", () => {
  const oldSave = packRun(newRun(0, 12345));
  delete oldSave.puzzleSeed;
  assert.deepEqual(puzzleAnswers(unpackRun(oldSave).puzzleSeed), [
    ["APX-101", "APX-103", "APX-105", "APX-108", "APX-112", "APX-115"],
    ["B-03", "D-04", "E-07"], "B3", 4, ["4171", "4173"], 4816,
  ]);
});

test("four manual slots and autosaves stay separate, with legacy saves in slot 1", t => {
  const storage = new Map();
  let storageFull = false;
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: key => storage.get(key) ?? null,
      setItem(key, value) {
        if (storageFull) throw new Error("Storage full");
        storage.set(key, value);
      },
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  const { run, records } = openingRun([0, 0, 0, 0, 0]);
  const snapshot = { run: packRun(run), records };
  assert.equal(loadSave(), null);
  assert.equal(hasManualSaves(false), false);
  assert.equal(writeSave({ ...snapshot, notes: "campaign auto" }), true);
  assert.equal(writeSave({ ...snapshot, notes: "campaign manual" }, { manual: true }), true);
  assert.equal(writeSave({ ...snapshot, notes: "legacy playtest" }, { staticMode: true }), true);
  assert.equal(writeSave({ ...snapshot, notes: "playtest manual" }, { playtest: true, manual: true }), true);
  assert.equal(loadSave().notes, "campaign auto");
  assert.equal(loadSave({ manual: true }).notes, "campaign manual");
  assert.equal(loadSave({ playtest: true }).notes, "legacy playtest");
  assert.equal(loadSave({ playtest: true, manual: true }).notes, "playtest manual");
  assert.equal(loadSave({ slot: 1 }).notes, "campaign manual");
  assert.equal(loadSave({ playtest: true, slot: 1 }).notes, "playtest manual");
  const slotDetails = {
    savedAt: "2026-12-09T15:00:00.000Z", thumbnail: "data:image/jpeg;base64,AA==", location: "Facilities", staticMode: true,
  };
  for (const slot of saveSlots.slice(1)) {
    assert.equal(writeSave({ ...snapshot, notes: "campaign " + slot, slotDetails }, { slot }), true);
    assert.equal(loadSave({ playtest: true, slot }), null);
  }
  for (const slot of saveSlots.slice(1)) {
    assert.equal(loadSave({ slot }).notes, "campaign " + slot);
    assert.deepEqual(loadSave({ slot }).slotDetails, slotDetails);
  }
  assert.equal(hasManualSaves(false), true);
  assert.equal(loadSave().notes, "campaign auto");
  assert.equal(writeSave(snapshot, { slot: 5 }), false);
  assert.equal(loadSave({ slot: 5 }), null);
  storageFull = true;
  assert.equal(writeSave(snapshot, { slot: 2 }), false);
  assert.equal(loadSave({ slot: 2 }).notes, "campaign 2");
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
