import { modules } from "./cases.mjs?v=4";
import { extras } from "./extras.mjs";
import { exposures, triage } from "./exposure.mjs";
import { makeTermination, REASON_LIMIT } from "./personnel.mjs";
import { pricedCost, pricedOption, quarterConditions, QUARTER_PROFILES } from "./situations.mjs";
export { modules, pricedOption, QUARTER_PROFILES, triage };

export const WIDTH = 960, HEIGHT = 576;
export const TARGET_QUOTE = 3150;
const BELL_SECONDS = 240;
const MOVE_SPEED = 242;
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = cents => currency.format(cents / 100);
export const signedMoney = cents => (cents < 0 ? "−" : "+") + money(Math.abs(cents));

const layouts = [
  [[219, 245], [482, 192], [718, 245], [705, 420], [176, 428]],
  [[705, 226], [211, 220], [221, 389], [477, 244], [783, 429]],
  [[483, 222], [718, 245], [714, 415], [236, 332], [178, 465]]
];
const stationIds = ["staff", "file-a", "file-b", "terminal", "elevator"];
const cases = modules.flatMap(module => module.cases);
const decisionForFlag = new Map([
  ...cases.flatMap(file => file.options.map(option => [option.flag, file.id])),
  ...triage.options.map(option => [option.flag, "service-routing"])
]);
const forecastableCosts = [
  ...cases.flatMap(file => (file.arrivals ?? []).map(notice => ({ ...notice, due: file.id, when: [notice.if] }))),
  ...exposures
];

export function newRun(profile = Math.floor(Math.random() * QUARTER_PROFILES), personnelSeed = Math.floor(Math.random() * 0x100000000)) {
  return {
    profile, personnelSeed, puzzleSeed: personnelSeed, conditions: quarterConditions(profile), price: 2400, initialPrice: 2400, moduleIndex: 0, caseIndex: 0,
    ledger: [], memos: [], flags: new Set(), discoveries: new Map(), terminations: [], closed: false
  };
}

function post(run, cents, reason) {
  if (run.closed) return;
  const previous = run.price;
  run.price = Math.max(0, run.price + cents);
  const change = run.price - previous;
  run.event = { cents: change, reason };
  return change;
}

function postNotices(run, notices) {
  for (const notice of notices) {
    notice.change = post(run, notice.cents, notice.reason);
    run.memos.push(notice);
  }
}

function dueExposures(run, due) {
  return exposures.filter(exposure => exposure.due === due && exposure.when.every(flag => run.flags.has(flag)));
}

function personnelNotices(run, milestone) {
  const notices = [];
  for (const termination of run.terminations) {
    if (termination.status !== "pending" || termination.due > milestone) continue;
    notices.push(termination.coverage);
    if (termination.lawsuit) notices.push(termination.lawsuit);
    termination.status = termination.lawsuit ? "sued" : "no-claim";
  }
  return notices;
}

export function createRoom(run) {
  const training = modules[run.moduleIndex];
  const file = training.cases[run.caseIndex];
  const arrivals = (file.arrivals ?? []).filter(event => run.flags.has(event.if));
  const officeIndex = cases.indexOf(file);
  const costs = [...arrivals, ...dueExposures(run, file.id)].map(notice => ({ ...pricedCost(run, notice) }));
  const notices = costs.concat(personnelNotices(run, officeIndex));
  postNotices(run, notices);
  const layout = layouts[(run.moduleIndex + run.caseIndex) % layouts.length];
  const stations = layout.map(([x, y], index) => ({ id: stationIds[index], x, y }));
  stations.push({ id: "brief", x: 467, y: 396 });
  const extra = extras[file.id];
  if (extra) stations.push({ id: extra.id, x: extra.x, y: extra.y, radius: 57 });
  return {
    run, file, stations, notices, extra, reviewed: new Set(), player: { x: 460, y: 482, facing: 1 },
    officeIndex, stride: 0, final: file.id === "bell", remaining: BELL_SECONDS, outcome: null, routing: null, termination: null
  };
}

export function chargeSteps(room) {
  room.stride = 0;
  post(room.run, -1, "Internal administration");
}

export function tick(room, dt, x, y) {
  if (room.run.closed) return;
  if (room.final) {
    room.remaining = Math.max(0, room.remaining - dt);
    if (room.remaining === 0) {
      closeQuarter(room);
      return;
    }
  }
  if (!x && !y) return;
  const player = room.player;
  const distance = Math.hypot(x, y);
  const dx = x / distance * MOVE_SPEED * dt;
  const dy = y / distance * MOVE_SPEED * dt;
  const nextX = Math.max(46, Math.min(WIDTH - 46, player.x + dx));
  const nextY = Math.max(118, Math.min(HEIGHT - 42, player.y + dy));
  room.stride += Math.hypot(nextX - player.x, nextY - player.y);
  player.x = nextX;
  player.y = nextY;
  if (x !== 0) player.facing = Math.sign(x);
  if (room.stride >= 154) {
    room.stride -= 154;
    post(room.run, -1, "Internal administration");
  }
}

export function stationName(room, id) {
  const { sources } = room.file;
  if (id === room.extra?.id) return room.extra.prompt;
  if (id === "staff") return room.termination ? "Review departure record" : sources[0].label;
  if (id === "file-a") return sources[1].label;
  if (id === "file-b") return sources[2].label;
  if (id === "terminal") {
    if (room.outcome) return "Review signed decision";
    return decisionReady(room) ? "Review decision" : "Check approval requirements";
  }
  if (id === "elevator") return room.final ? "Wait for earnings bell" : "Next department";
  return "Read assignment";
}

export function nearestStation(room) {
  let nearest;
  let limit = 88;
  for (const station of room.stations) {
    const distance = Math.hypot(room.player.x - station.x, room.player.y - station.y);
    if (distance < limit && distance < (station.radius ?? 88)) {
      nearest = station;
      limit = distance;
    }
  }
  return nearest;
}

export function inspectExtra(room) {
  const { run, extra } = room;
  if (!extra || run.closed) return;
  post(run, -1, "Incidental office time");
  if (!run.discoveries.has(extra.id)) {
    run.discoveries.set(extra.id, { department: room.file.department, title: extra.title, copy: extra.copy });
  }
  return run.discoveries.get(extra.id);
}

export function resolveExtra(room, index) {
  const { run, extra } = room;
  const option = extra?.options[index];
  const discovery = run.discoveries.get(extra?.id);
  if (!option || !discovery || discovery.choice || run.closed) return false;
  discovery.choice = option;
  post(run, option.cents, option.name);
  if (option.flag) run.flags.add(option.flag);
  return true;
}

export function readSource(room, index, { chargeReview = true } = {}) {
  const source = room.file.sources[index];
  if (!source || room.run.closed || (index === 0 && room.termination)) return;
  if (chargeReview) {
    post(room.run, room.reviewed.has(index) ? -1 : -6, index === 0 ? "Staff consultation" : "Records review");
  }
  room.reviewed.add(index);
  return source;
}

export function fireEmployee(room, category, reason) {
  if (room.run.closed || room.termination || !room.reviewed.has(0) || typeof reason !== "string") return;
  reason = reason.trim();
  if (reason.length === 0 || reason.length > REASON_LIMIT) return;
  const termination = makeTermination(room, category, reason, room.officeIndex, cases.length);
  if (!termination) return;
  room.termination = termination;
  room.run.terminations.push(termination);
  post(room.run, termination.savings, "Payroll reduction · " + termination.name);
  return termination;
}

export function missingEvidence(room, option) {
  return (option.need ?? []).filter(index => !room.reviewed.has(index)).map(index => room.file.sources[index].label);
}

export function decisionReady(room) {
  return terminalRequirements(room).length === 0;
}

export function terminalRequirements(room) {
  const missing = [];
  if (!room.reviewed.has(0)) missing.push("Speak to " + room.file.sources[0].name + " at the staff desk.");
  if (!room.reviewed.has(1) && !room.reviewed.has(2)) missing.push("Read at least one company record.");
  if (room.file.workflow === "triage" && !room.routing) missing.push("Route the technician at the Service Desk.");
  return missing;
}

export function resolveTriage(room, index) {
  const base = triage.options[index];
  if (room.file.workflow !== "triage" || !base || room.routing || room.run.closed) return false;
  const option = pricedOption(room.run, base);
  room.routing = option;
  room.run.flags.add(option.flag);
  room.run.ledger.push({ department: room.file.department, ...option });
  post(room.run, option.cents, option.name);
  return true;
}

export function forecastExposure(room, flag) {
  if (room.reviewed.size === 0 && room.file.workflow !== "triage") return [];
  const selectedDecisions = new Set(room.run.ledger.map(entry => decisionForFlag.get(entry.flag)));
  return forecastableCosts
    .filter(exposure => exposure.when.includes(flag))
    .filter(exposure => exposure.when.every(required =>
      required === flag || room.run.flags.has(required) || !selectedDecisions.has(decisionForFlag.get(required))))
    .map(exposure => ({
      ...pricedCost(room.run, exposure),
      expected: exposure.when.every(required => required === flag || room.run.flags.has(required))
    }));
}

export function sign(room, index) {
  const base = room.file.options[index];
  if (!base || room.outcome || room.run.closed || !decisionReady(room) || missingEvidence(room, base).length) return false;
  recordDecision(room, base);
  return true;
}

function recordDecision(room, base) {
  const option = pricedOption(room.run, base);
  post(room.run, option.cents, option.name);
  room.run.flags.add(option.flag);
  room.outcome = option;
  room.run.ledger.push({ department: room.file.department, ...option });
}

export function canAdvance(room) {
  return Boolean(room.outcome) && !room.run.closed;
}

export function advance(run) {
  run.caseIndex += 1;
  if (run.caseIndex < modules[run.moduleIndex].cases.length) return false;
  run.caseIndex = 0;
  run.moduleIndex += 1;
  return true;
}

export function closeQuarter(room) {
  if (!room.final || room.run.closed) return false;
  if (!room.outcome) recordDecision(room, room.file.options.at(-1));
  postNotices(room.run, dueExposures(room.run, "close").map(notice => ({ ...pricedCost(room.run, notice) })));
  postNotices(room.run, personnelNotices(room.run, cases.length));
  room.remaining = 0;
  room.run.closed = true;
  return true;
}
