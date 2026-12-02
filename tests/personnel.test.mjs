import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, closeQuarter, createRoom, fireEmployee, newRun, readSource } from "../dist/game.mjs";

test("a termination requires a conversation and a written reason and posts payroll once", () => {
  const run = newRun(0, 0);
  const room = createRoom(run);
  assert.equal(fireEmployee(room, "reduction", "Budget adjustment"), undefined);
  readSource(room, 0);
  const quote = run.price;
  assert.equal(fireEmployee(room, "reduction", "   "), undefined);
  assert.equal(fireEmployee(room, "unknown", "Budget adjustment"), undefined);
  assert.equal(run.price, quote);
  const dismissal = fireEmployee(room, "reduction", " Budget adjustment ");
  assert.equal(dismissal.reason, "Budget adjustment");
  assert.equal(run.price, quote + dismissal.savings);
  assert.equal(room.reviewed.has(0), true);
  assert.equal(readSource(room, 0), undefined);
  assert.equal(fireEmployee(room, "reduction", "New reason"), undefined);
  assert.equal(run.terminations.length, 1);
});

test("a lawsuit can hit the quote two departments later and posts only once", () => {
  for (const [category, status] of [["directive", "sued"], ["reduction", "no-claim"]]) {
    const run = newRun(0, 0);
    const room = createRoom(run);
    readSource(room, 0);
    readSource(room, 1);
    const dismissal = fireEmployee(room, category, "Closing shift consolidation");
    assert.equal(dismissal.status, "pending");
    advance(run);
    assert.equal(createRoom(run).notices.length, 0);
    advance(run);
    const quote = run.price;
    const notices = createRoom(run).notices;
    assert.equal(dismissal.status, status);
    assert.equal(notices.length, status === "sued" ? 2 : 1);
    assert.equal(run.price, quote + notices.reduce((sum, notice) => sum + notice.cents, 0));
    assert.equal(createRoom(run).notices.length, 0);
  }
});

test("pending employment costs settle at the bell and cannot push the quote below zero", () => {
  const run = newRun(0, 0);
  run.moduleIndex = run.caseIndex = 2;
  const room = createRoom(run);
  readSource(room, 0);
  const dismissal = fireEmployee(room, "directive", "Objected to the published figures");
  run.price = 1;
  assert.ok(closeQuarter(room));
  assert.notEqual(dismissal.status, "pending");
  assert.equal(run.price, 0);
  assert.equal(run.memos[0].change, 0);
  assert.equal(closeQuarter(room), false);
  assert.equal(fireEmployee(room, "reduction", "Late attempt"), undefined);
});
