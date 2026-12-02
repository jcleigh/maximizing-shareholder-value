import assert from "node:assert/strict";
import { test } from "node:test";
import {
  QUARTER_PROFILES, TARGET_QUOTE, advance, closeQuarter, createRoom, decisionReady,
  forecastExposure, newRun, pricedOption, readSource, resolveTriage, sign, terminalRequirements
} from "../dist/game.mjs";

function play(profile, path, route) {
  const run = newRun(profile);
  for (const [index, selection] of path.entries()) {
    const room = createRoom(run);
    if (room.file.workflow === "triage") assert.ok(resolveTriage(room, route));
    const sources = new Set([0, ...(room.file.options[selection].need ?? [])]);
    if (!sources.has(1) && !sources.has(2)) sources.add(1);
    for (const source of sources) readSource(room, source);
    assert.ok(sign(room, selection));
    if (index === path.length - 1) assert.ok(closeQuarter(room));
    else advance(run);
  }
  return run;
}

const informedRoutes = [
  "111010010", "101010010", "111001010", "101001010",
  "111010101", "101010101", "111001101", "101001101"
];

test("each quarter rewards an informed route and rejects the headline-gain route", () => {
  for (let profile = 0; profile < QUARTER_PROFILES; profile++) {
    const greedy = play(profile, Array(9).fill(0), 1);
    assert.ok(greedy.price < TARGET_QUOTE);
    assert.ok(greedy.memos.some(memo => memo.reason === "Margin guidance repriced"));
    const informed = play(profile, Array.from(informedRoutes[profile], Number), 1);
    assert.ok(informed.price >= TARGET_QUOTE + 125);
    assert.ok(informed.memos.every(memo => !memo.when));
  }
});

test("every route without an evidence-gated choice misses the board target", () => {
  let best = 0;
  for (let profile = 0; profile < QUARTER_PROFILES; profile++) {
    for (let mask = 0; mask < 2 ** 9; mask++) {
      const path = Array.from({ length: 9 }, (_, index) => ((mask >> index) & 1) * 2);
      for (const route of [0, 1]) best = Math.max(best, play(profile, path, route).price);
    }
  }
  // Each of the optional office interactions is worth less than a dime.
  assert.ok(best + 90 < TARGET_QUOTE);
});

test("each terminal needs staff and a file, in either order", () => {
  const run = newRun(0);
  for (let index = 0; index < 9; index++) {
    const room = createRoom(run);
    if (room.file.workflow === "triage") assert.ok(resolveTriage(room, 0));
    assert.equal(terminalRequirements(room).length, 2);
    assert.equal(sign(room, 0), false);
    const first = index % 2 ? 0 : 2;
    readSource(room, first);
    assert.equal(decisionReady(room), false);
    assert.equal(sign(room, 0), false);
    readSource(room, first === 0 ? 1 : 0);
    assert.equal(decisionReady(room), true);
    assert.equal(sign(room, 0), true);
    if (index < 8) advance(run);
  }
});

test("a forecast uses the current quarter and omits risks a prior choice ruled out", () => {
  for (const profile of [0, 1]) {
    for (const selection of [0, 1]) {
      const run = newRun(profile);
      const facilities = createRoom(run);
      readSource(facilities, 0);
      readSource(facilities, 1);
      const forecast = forecastExposure(facilities, "maintenance-cut");
      const invoice = forecast.find(cost => cost.reason === "Emergency technician callout");
      assert.equal(invoice.cents, profile === 0 ? -142 : -60);
      assert.ok(sign(facilities, selection));
      advance(run);
      const purchasing = createRoom(run);
      assert.deepEqual(forecastExposure(purchasing, "parts-sold"), []);
      assert.equal(pricedOption(run, purchasing.file.options[0]).cents, profile === 0 ? 185 : 229);
      readSource(purchasing, 1);
      const risk = forecastExposure(purchasing, "parts-sold").find(cost => cost.reason === "Second-day branch outage");
      if (selection === 0) assert.equal(risk.expected, true);
      else assert.equal(risk, undefined);
    }
  }
});

test("the bell releases the standard statement when the boardroom stays unsigned", () => {
  const run = newRun(0);
  run.moduleIndex = run.caseIndex = 2;
  const boardroom = createRoom(run);
  assert.equal(decisionReady(boardroom), false);
  assert.ok(closeQuarter(boardroom));
  assert.equal(run.ledger[0].flag, "guidance-standard");
  assert.equal(run.price, 2365);
  assert.equal(closeQuarter(boardroom), false);
});
