const storageKey = "apex-fmv-campaign-v1";
export const saveSlots = [1, 2, 3, 4];
export const openingRooms = {
  maintenance: { name: "Marlene", department: "Facilities", extension: "214", records: "Renewal worksheet", routine: "vendor renewal routing", advanced: "coverage for the six busiest machines", weekly: 480, savings: { "maintenance-cut": 65, "maintenance-targeted": 150 } },
  inventory: { name: "Ken", department: "Purchasing", extension: "229", records: "Parts approval register", routine: "distributor approval and stock routing", advanced: "matching discontinued models to bin tags", weekly: 460, savings: { "parts-sold": 120, "parts-trimmed": 180 } },
  dispatch: { name: "Sandra", department: "Service Desk", extension: "240", records: "Outgoing page log", routine: "technician paging and dispatch records", advanced: "branch priority and callout exceptions", weekly: 440, savings: { "desk-cut": 240, "desk-budget": 75 } },
  staffing: { name: "Rita", department: "Personnel", extension: "251", records: "Evening shift handoff", routine: "filing the evening handoff", advanced: "fitting both crews into a two-hour overlap", weekly: 450, savings: { "shift-cut": 170, "shift-trial": 110 } },
  checks: { name: "Luis", department: "Operations", extension: "268", records: "Release ledger", routine: "filing the dock tally", advanced: "matching serials and checking signed handoffs", weekly: 460, savings: { "checks-cut": 130, "checks-trial": 165 } },
};

export const campaignRooms = {
  training: { name: "Lynn", department: "Training", extension: "302", records: "Practice terminal history", routine: "entering repeat orders", advanced: "correcting and rerouting an existing order", weekly: 490, savings: { "training-cut": 200, "training-trial": 135 } },
  client: { name: "Martin", department: "Account Services", extension: "312", records: "Renewal contact sheet", routine: "routing renewal paperwork", advanced: "reconciling exceptions with renewal terms", weekly: 520, savings: { "renewal-announced": 180, "renewal-signed": 105 } },
  numbers: { name: "Elaine", department: "Finance", extension: "338", records: "Earnings reconciliation", routine: "assembling the quarter’s earnings release", advanced: "reconciling severance and recurring costs", weekly: 540, savings: { "numbers-adjusted": 190, "numbers-both": 120 } },
  bell: { name: "June", department: "Boardroom" },
};

export const contacts = { ...openingRooms, ...campaignRooms };

export function signedCase(room, advanced = false) {
  return {
    id: room.file.id, decision: room.outcome.name, flag: room.outcome.flag,
    advanced: Boolean(advanced), routing: room.routing?.name ?? null,
  };
}

export function packRun(run) {
  return { ...run, flags: [...run.flags], discoveries: [...run.discoveries] };
}

export function unpackRun(data) {
  return { ...data, flags: new Set(data.flags), discoveries: new Map(data.discoveries) };
}

function saveKey(playtest, manual, slot) {
  const key = storageKey + (playtest ? "-static" : "");
  if (slot === undefined) return manual ? key + "-manual" : key;
  if (!saveSlots.includes(slot)) throw new RangeError("Invalid save slot");
  // Slot 1 retains the key used by the original manual save.
  return key + (slot === 1 ? "-manual" : "-manual-" + slot);
}

export function loadSave({ staticMode = false, playtest = staticMode, manual = false, slot } = {}) {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey(playtest, manual, slot)));
    if (Number.isFinite(data?.run?.price) && Array.isArray(data.run.flags) &&
        Array.isArray(data.run.discoveries) && Array.isArray(data.records)) return data;
  } catch {
    // A denied or corrupt save should leave the game accessible.
  }
  return null;
}

export function writeSave(save, { staticMode = false, playtest = staticMode, manual = false, slot } = {}) {
  try {
    localStorage.setItem(saveKey(playtest, manual, slot), JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function hasManualSaves(playtest) {
  return saveSlots.some(slot => loadSave({ playtest, slot }));
}

export function beginInvestigation(records) {
  const state = {
    stage: "first", marks: {}, departures: [], work: null,
    room: null, screen: "entrance", destination: "desk", ending: null,
  };
  recordDeparture(state, records, "first");
  return state;
}

const firstRoster = ["maintenance", "inventory", "dispatch"];
// Staff enter the pool at a later checkpoint, after the player has moved on.
const openingRoster = [...firstRoster, "staffing", "checks"];
const checkpoints = {
  first: firstRoster,
  second: openingRoster,
  audit: [...openingRoster, "training"],
  final: [...openingRoster, "training", "client"],
};

export function recordDeparture(state, records, checkpoint) {
  const prior = state.departures.find(item => item.checkpoint === checkpoint);
  if (prior) return prior;
  const candidates = records.flatMap(record => {
    if (!checkpoints[checkpoint].includes(record.id) ||
        state.departures.some(item => item.id === record.id)) return [];
    const contact = contacts[record.id];
    const learned = record.advanced ? contact.advanced : contact.routine;
    const savings = contact.weekly + (contact.savings[record.flag] ?? 0) + (record.advanced ? 100 : 0);
    return [{ id: record.id, learned, savings, decision: record.decision, routing: record.routing, checkpoint }];
  });
  candidates.sort((a, b) => b.savings - a.savings || a.id.localeCompare(b.id));
  const selected = candidates[0];
  if (!selected) return null;
  const departure = { ...selected, reference: "TR-" + (41 + state.departures.length), authorization: "91-C", severance: 2 * selected.savings };
  state.departures.push(departure);
  return departure;
}
