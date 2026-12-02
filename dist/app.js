import {
  QUARTER_PROFILES, TARGET_QUOTE, advance, canAdvance, chargeSteps, closeQuarter, createRoom, decisionReady,
  fireEmployee, forecastExposure, inspectExtra, missingEvidence, modules, money, nearestStation, newRun, pricedOption,
  readSource, resolveExtra, resolveTriage, sign, signedMoney, stationName, terminalRequirements, tick, triage
} from "./game.mjs";
import { draw } from "./art.js";
import { REASON_LIMIT, terminationCategories, terminationQuote } from "./personnel.mjs";

const get = id => document.getElementById(id);
const elements = Object.fromEntries([
  "arena", "screen", "screen-kicker", "screen-title", "screen-copy", "primary", "secondary",
  "tape-label", "hud", "price", "quote-event", "location", "clock", "case-status", "feed",
  "prompt", "pause", "notes", "music", "effects", "dossier", "dossier-close", "dossier-title",
  "dossier-kicker", "dossier-copy", "dossier-actions"
].map(id => [id, get(id)]));
const monitor = elements.arena.parentElement;
const keys = new Set();
const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);
const tracks = Array.isArray(window.APEX_TRACKS) ? window.APEX_TRACKS : [];
const departments = new Map(modules.flatMap(module => module.cases.map(file => [file.id, file.department])));
const music = new Audio();
music.loop = true;
music.preload = "none";
let sound;
let mode = "title";
let choosePrimary;
let run;
let room;
let previousFrame;
let overlay = false;
let selectedTrack;
let trackingTimeout;

function volume(control) {
  return Number(elements[control].value) / 100;
}

function startAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (AudioContext) {
    sound ??= new AudioContext();
    if (sound.state === "suspended") sound.resume().catch(() => {});
  }
}

function tone(notes) {
  if (sound?.state !== "running" || volume("effects") === 0) return;
  for (const [index, hz] of notes.entries()) {
    const oscillator = sound.createOscillator();
    const envelope = sound.createGain();
    const time = sound.currentTime + index * .15;
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(hz, time);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.0002, volume("effects") * .14), time + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + .23);
    oscillator.connect(envelope).connect(sound.destination);
    oscillator.start(time);
    oscillator.stop(time + .24);
  }
}

function playTrack(index) {
  if (tracks.length === 0) return;
  const file = tracks[index % tracks.length];
  if (typeof file !== "string" || !file.trim()) return;
  const url = new URL("./audio/" + encodeURIComponent(file.trim()), import.meta.url);
  if (url.href !== selectedTrack) {
    selectedTrack = url.href;
    music.src = url.href;
  }
  music.volume = volume("music");
  music.play().catch(() => {});
}

elements.music.addEventListener("input", () => { music.volume = volume("music"); });

function rollTape() {
  monitor.classList.remove("tracking");
  void monitor.offsetWidth;
  monitor.classList.add("tracking");
  window.clearTimeout(trackingTimeout);
  trackingTimeout = window.setTimeout(() => monitor.classList.remove("tracking"), 560);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function updateTransport() {
  elements.pause.disabled = mode !== "play" && mode !== "pause";
  elements.pause.textContent = mode === "pause" ? "Resume" : "Pause";
  elements.notes.disabled = mode !== "play";
  elements.hud.hidden = mode !== "play";
  elements["tape-label"].hidden = mode === "play";
  elements.feed.hidden = mode !== "play" || !room?.notices.length || overlay;
  elements.prompt.hidden = mode !== "play" || overlay;
}

function card(nextMode, kicker, title, copy, button, callback, restart = false) {
  mode = nextMode;
  keys.clear();
  hideDossier();
  elements.screen.hidden = false;
  elements["screen-kicker"].textContent = kicker;
  elements["screen-title"].textContent = title;
  elements["screen-copy"].textContent = copy;
  elements.primary.textContent = button;
  elements.secondary.hidden = !restart;
  elements.secondary.textContent = nextMode === "restart" ? "Keep this run" : "Restart tape";
  choosePrimary = callback;
  updateTransport();
  rollTape();
  elements.primary.focus({ preventScroll: true });
}

function orientation() {
  startAudio();
  const next = newRun();
  run = next.profile === run?.profile
    ? newRun((next.profile + 1 + Math.floor(Math.random() * (QUARTER_PROFILES - 1))) % QUARTER_PROFILES)
    : next;
  room = null;
  selectedTrack = undefined;
  moduleCard();
}

function moduleCard(previous) {
  const training = modules[run.moduleIndex];
  playTrack(run.moduleIndex);
  const kicker = "Module 0" + (run.moduleIndex + 1) + " · " + training.name;
  const copy = previous
    ? "Promotion approved: " + previous.promotion + ". " + previous.authority + " " + training.copy
    : "Close at " + money(TARGET_QUOTE) + " or higher to pass. " + training.copy;
  if (previous) tone([523, 659, 784]);
  card("module", kicker, training.title, copy, "Begin module", enterDepartment);
}

function enterDepartment() {
  room = createRoom(run);
  draw(room);
  resume();
  showAssignment();
}

function resume() {
  startAudio();
  playTrack(run.moduleIndex);
  mode = "play";
  keys.clear();
  elements.screen.hidden = true;
  document.activeElement?.blur();
  updateTransport();
  updateHud();
}

function pause() {
  if (mode !== "play" && mode !== "restart") return;
  music.pause();
  card("pause", "Tape transport · Paused", "Training paused", "The simulation and the earnings clock will resume when you press play.", "Resume training", resume, true);
}

function showDossier(kicker, title, paragraphs, actions = []) {
  overlay = true;
  keys.clear();
  elements["dossier-kicker"].textContent = kicker;
  elements["dossier-title"].textContent = title;
  elements["dossier-copy"].replaceChildren(...paragraphs.map(item => typeof item === "string" ? element("p", item) : item));
  elements["dossier-actions"].replaceChildren(...actions);
  elements["dossier-close"].textContent = mode === "report" ? "Back to report" : "Close";
  elements.dossier.hidden = false;
  elements.dossier.querySelector(".dossier-body").scrollTop = 0;
  elements["dossier-close"].focus({ preventScroll: true });
  updateTransport();
}

function hideDossier() {
  overlay = false;
  elements.dossier.hidden = true;
  if (elements.dossier.contains(document.activeElement)) document.activeElement.blur();
}

function closeDossier() {
  hideDossier();
  updateTransport();
  updateHud();
}

function memoLine(notice) {
  const amount = signedMoney(notice.cents);
  const impact = notice.change === notice.cents ? amount : amount + " booked · " + signedMoney(notice.change) + " on ASE.";
  return element("p", impact + " " + notice.text, "notice");
}

function showAssignment() {
  const notices = room.notices.map(memoLine);
  if (run.caseIndex === 0) {
    const condition = run.conditions[run.moduleIndex];
    notices.unshift(element("p", condition.name + " · " + condition.copy, "notice"));
  }
  const directions = room.final ? "The clock is live. " + decisionInstructions() : decisionInstructions();
  const actions = room.file.workflow === "triage" && !room.routing
    ? [addButton("Answer the page", triagePanel)] : [];
  showDossier(room.file.department + " · Assignment", room.file.title, [room.file.brief, ...notices, directions], actions);
}

function addButton(label, callback, className) {
  const button = element("button", label, className);
  button.type = "button";
  button.addEventListener("click", callback);
  return button;
}

function decisionInstructions() {
  if (room.termination) return "The staff conversation is on file. Review a company record and complete any outstanding work before approval.";
  const briefing = "Talk to staff and read at least one file to unlock approval.";
  switch (room.file.workflow) {
    case "triage": return (room.routing ? "Next, set the on-call coverage policy. " : "Two branches are waiting. Route the technician first. ") + briefing;
    case "staff": return "Discuss the proposal with " + room.file.sources[0].name + " at the staff desk, then review a file before you sign.";
    case "proofs": return "The two earnings proofs are in File 01. Speak to the controller and read a file before choosing a headline.";
    default: return briefing;
  }
}

function priceButton(title, cents, action) {
  const button = addButton("", action, "decision-option");
  button.append(element("span", title), element("span", signedMoney(cents), cents > 0 ? "gain" : "loss"));
  return button;
}

function exposureNotes(flag) {
  return forecastExposure(room, flag).map(exposure => {
    const destination = departments.get(exposure.due) ?? "the earnings call";
    const copy = exposure.expected
      ? "Expected " + signedMoney(exposure.cents) + " at " + destination + " · " + exposure.reason
      : "Risk " + signedMoney(exposure.cents) + " " + exposure.condition;
    return element("p", copy, "evidence exposure");
  });
}

function triagePanel() {
  if (room.routing) return decisionPanel();
  const status = run.flags.has("maintenance-cut") ? triage.uncovered : triage.covered;
  const options = triage.options.map((base, index) => {
    const option = pricedOption(run, base);
    const row = element("div", "", "decision-row");
    row.append(priceButton(option.name, option.cents, () => {
      if (!resolveTriage(room, index)) return;
      tone([390, 510]);
      updateHud();
      const actions = decisionReady(room) ? [addButton("Review coverage policy", decisionPanel)] : [];
      showDossier("Service Desk · Dispatch log", "Technician paged",
        [option.result, ...terminalRequirements(room)], actions);
    }));
    row.append(...exposureNotes(option.flag));
    return row;
  });
  showDossier("Service Desk · Incoming page", triage.title, [triage.copy, status], options);
}

function decisionPanel() {
  if (room.outcome) {
    showDossier(room.file.department + " · Filed", room.outcome.name, [room.outcome.result, signedMoney(room.outcome.cents) + " at filing."]);
    return;
  }
  if (!decisionReady(room)) {
    const actions = room.file.workflow === "triage" && !room.routing
      ? [addButton("Answer the page", triagePanel)] : [];
    showDossier(room.file.department, "Approval locked", terminalRequirements(room), actions);
    return;
  }
  const options = room.file.options.map((base, index) => {
    const option = pricedOption(run, base);
    const missing = missingEvidence(room, option);
    const button = priceButton(option.name, option.cents, () => {
      if (!sign(room, index)) return;
      tone(option.cents > 0 ? [590, 740] : [250, 165]);
      updateHud();
      showDossier("Decision filed · " + money(run.price), option.name, [option.result,
        room.final ? "Analysts will react to the statement at the bell." : "Continue the training tape or close this to explore."],
      [addButton(room.final ? "Close at the bell" : "Continue to next department", goToElevator)]);
    });
    button.disabled = Boolean(missing.length);
    const row = element("div", "", "decision-row");
    row.append(button);
    if (missing.length) row.append(element("p", "Required: " + missing.join(" · "), "evidence"));
    row.append(...exposureNotes(option.flag));
    return row;
  });
  const context = { triage: "Coverage policy", staff: "Staff meeting", proofs: "Release proofs" }[room.file.workflow] ?? "Decision terminal";
  showDossier(room.file.department + " · " + context, room.file.title,
    [room.file.brief, "Quotes show the change at filing. Later costs can land elsewhere."], options);
}

function extraPanel() {
  const discovery = inspectExtra(room);
  if (!discovery) return;
  const { extra } = room;
  const echoes = (extra.echoes ?? []).filter(echo => run.flags.has(echo.if)).map(echo => echo.copy);
  const copy = [extra.copy, ...echoes];
  if (!discovery.choice && extra.prop === "phone") tone([380, 380]);
  if (!discovery.choice && extra.prop === "pager") tone([640, 640]);
  const actions = discovery.choice ? [] : extra.options.map(({ name }, index) => addButton(name, () => {
    if (!resolveExtra(room, index)) return;
    const { choice } = discovery;
    tone(choice.cents > 0 ? [480, 610] : [290]);
    updateHud();
    showDossier(room.file.department + " · " + signedMoney(choice.cents), extra.title, [...copy, choice.result]);
  }, "secondary"));
  if (discovery.choice) copy.push(discovery.choice.result);
  updateHud();
  showDossier(room.file.department, extra.title, copy, actions);
}

function departureCopy(termination) {
  return [
    termination.category + " · " + signedMoney(termination.savings) + " on the ASE ticker",
    "Reason filed: " + termination.reason
  ];
}

function terminationForm() {
  const name = room.file.sources[0].name;
  const form = element("form", "", "employment-form");
  const categoryLabel = element("label", "HR classification");
  const category = element("select");
  category.required = true;
  for (const { id, title } of terminationCategories) {
    const option = element("option", title);
    option.value = id;
    category.append(option);
  }
  categoryLabel.append(category);
  const reasonLabel = element("label", "Reason for dismissal");
  const reason = element("textarea");
  reason.rows = 2;
  reason.maxLength = REASON_LIMIT;
  reason.required = true;
  reasonLabel.append(reason);
  const estimate = element("p", "", "notice");
  const submit = element("button", "Fire " + name.split(" ")[0]);
  submit.type = "submit";
  const updateEstimate = () => {
    const quote = terminationQuote(room, category.value);
    estimate.textContent = signedMoney(quote.savings) + " now. " + signedMoney(-quote.coverage) +
      " for vacancy coverage later. HR estimates a " + quote.claimRisk + "% chance of a lawsuit, with a " +
      money(quote.claimReserve) + " reserve if filed.";
  };
  category.addEventListener("change", updateEstimate);
  reason.addEventListener("input", () => reason.setCustomValidity(""));
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!reason.value.trim()) {
      reason.setCustomValidity("Enter a reason before filing.");
      reason.reportValidity();
      return;
    }
    const termination = fireEmployee(room, category.value, reason.value);
    if (!termination) return;
    tone([480, 610]);
    updateHud();
    draw(room);
    showDossier(room.file.department + " · Personnel", name + " dismissed", [
      ...departureCopy(termination), "Payroll has updated the quote. The vacancy and any lawsuit will reach Finance later."
    ]);
  });
  form.append(categoryLabel, reasonLabel, estimate, submit);
  updateEstimate();
  showDossier(room.file.department + " · Personnel action", "Dismiss " + name,
    ["Apex requires a classification and a written reason before it will remove an employee from payroll."], [form]);
}

function notesPanel(report = false) {
  const paragraphs = [];
  if (report) {
    paragraphs.push("Opening quote " + money(run.initialPrice) + ". Closing quote " + money(run.price) + ". " + signedMoney(run.price - run.initialPrice) + " this quarter.");
    paragraphs.push("Board target " + money(TARGET_QUOTE) + " · " + (run.price >= TARGET_QUOTE ? "Met" : "Missed"));
    paragraphs.push(run.price >= TARGET_QUOTE
      ? "The board has authorized a celebration. Remaining staff will set up the chairs."
      : "The board has scheduled a follow-up on operational efficiency.");
    paragraphs.push(element("p", "Quarter conditions · " + run.conditions.map(condition => condition.name).join(" / "), "notice"));
  } else {
    paragraphs.push(room.file.department + " · " + room.file.title);
    const condition = run.conditions[run.moduleIndex];
    paragraphs.push(element("p", condition.name + " · " + condition.copy, "notice"));
    for (const [index, source] of room.file.sources.entries()) {
      if (room.reviewed.has(index)) paragraphs.push(element("p", source.name + " — " + source.text, "notice"));
    }
  }
  if (run.ledger.length) {
    paragraphs.push(element("h3", "Decisions filed"));
    for (const entry of run.ledger) {
      const line = element("p", entry.result, "ledger-entry");
      line.prepend(element("strong", entry.department + " · " + entry.name + " · " + signedMoney(entry.cents)));
      paragraphs.push(line);
    }
  }
  if (run.memos.length) {
    paragraphs.push(element("h3", "Costs that came back"));
    paragraphs.push(...run.memos.map(memoLine));
  }
  if (run.terminations.length) {
    paragraphs.push(element("h3", "Staff dismissed"));
    for (const termination of run.terminations) {
      const status = { pending: "Finance review pending.", sued: "Lawsuit filed.", "no-claim": "No lawsuit filed this quarter." }[termination.status];
      const line = element("p", departureCopy(termination).join(" · ") + " · " + status, "ledger-entry");
      line.prepend(element("strong", termination.department + " · " + termination.name));
      paragraphs.push(line);
    }
  }
  if (run.discoveries.size) {
    paragraphs.push(element("h3", "Other business"));
    for (const entry of run.discoveries.values()) {
      const line = element("p", entry.choice?.result ?? entry.copy, "ledger-entry");
      line.prepend(element("strong", entry.department + " · " + entry.title));
      paragraphs.push(line);
    }
  }
  showDossier(report ? "ASE · APEX quarterly earnings" : "Executive case notes", report ? "End of quarter" : "Your file", paragraphs);
}

function finishQuarter() {
  tone([659, 880, 1175, 880]);
  const passed = run.price >= TARGET_QUOTE;
  const ending = passed
    ? "The board is pleased. Chairs for the celebration will be set up by remaining staff."
    : "The board called your results an opportunity for further training.";
  card("report", "Quarterly earnings · " + (passed ? "Target met" : "Target missed"), money(run.price) + " at the bell",
    "Board target " + money(TARGET_QUOTE) + ". " + signedMoney(run.price - run.initialPrice) + " this quarter. " + ending,
    "Play tape again", orientation, true);
  elements.secondary.textContent = "Read earnings report";
}

function goToElevator() {
  if (!canAdvance(room)) {
    showDossier("Elevator", "An unsigned assignment", ["File a decision before you leave this department.", decisionInstructions()]);
    return;
  }
  if (room.final) {
    closeQuarter(room);
    finishQuarter();
    return;
  }
  const previous = modules[run.moduleIndex];
  if (advance(run)) moduleCard(previous);
  else enterDepartment();
}

function interact() {
  const station = nearestStation(room);
  if (!station) return;
  if (station.id === room.extra?.id) extraPanel();
  else if (station.id === "terminal") decisionPanel();
  else if (station.id === "elevator") goToElevator();
  else if (station.id === "brief") showAssignment();
  else if (station.id === "staff" && room.termination) {
    showDossier(room.file.department + " · Personnel", "Desk vacant", departureCopy(room.termination));
  } else {
    const index = station.id === "staff" ? 0 : station.id === "file-a" ? 1 : 2;
    const source = readSource(room, index);
    if (!source) return;
    tone([385]);
    updateHud();
    const actions = [];
    const paragraphs = [source.text];
    if (index === 0 && room.file.workflow === "staff" && decisionReady(room)) actions.push(addButton("Discuss the proposal", decisionPanel));
    if (index === 1 && room.file.workflow === "proofs") {
      const proofs = element("div", "", "proofs");
      proofs.append(element("p", "Reported earnings · 42¢ per share · Down 1¢", "notice"),
        element("p", "Adjusted earnings · 57¢ per share · Up 14¢", "notice"));
      paragraphs.push(proofs);
      if (decisionReady(room)) actions.push(addButton("Choose the headline", decisionPanel));
    }
    if (index > 0 && room.file.workflow === "staff" && decisionReady(room)) actions.push(addButton("Review the proposal", decisionPanel));
    if (index === 0) actions.push(addButton("Dismiss on the spot", terminationForm, "secondary personnel-action"));
    showDossier(index === 0 ? room.file.staff : room.file.department + " · Company records", source.name, paragraphs, actions);
  }
}

function updateHud() {
  if (mode !== "play") return;
  const { event } = run;
  const station = nearestStation(room);
  elements.price.textContent = money(run.price);
  elements["quote-event"].textContent = event ? (event.cents ? signedMoney(event.cents) : "$0.00") + " " + event.reason : "Opening quote";
  elements["quote-event"].className = !event?.cents ? "" : event.cents > 0 ? "up" : "down";
  elements.location.textContent = room.file.department;
  const remaining = Math.ceil(room.remaining);
  const time = Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0");
  elements.clock.textContent = room.final ? "BELL IN " + time : "MODULE 0" + (run.moduleIndex + 1) + " · DESK " + (run.caseIndex + 1) + "/3";
  const staff = room.reviewed.has(0) ? "Staff ✓" : "Staff needed";
  const file = room.reviewed.has(1) || room.reviewed.has(2) ? "File ✓" : "File needed";
  elements["case-status"].textContent = room.outcome ? "Decision filed" : staff + " · " + file;
  elements.feed.textContent = room.notices.length ? "Incoming memo · N to review" : "";
  elements.prompt.hidden = !station || overlay;
  if (station) elements.prompt.textContent = "[E] " + stationName(room, station.id);
}

function frame(now) {
  const dt = Math.min((now - (previousFrame ?? now)) / 1000, .05);
  previousFrame = now;
  if (mode === "play") {
    const x = Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft"));
    const y = Number(keys.has("KeyS") || keys.has("ArrowDown")) - Number(keys.has("KeyW") || keys.has("ArrowUp"));
    tick(room, dt, x, y);
    draw(room);
    updateHud();
    if (run.closed) finishQuarter();
  }
  requestAnimationFrame(frame);
}

elements.primary.addEventListener("click", () => { (choosePrimary ?? orientation)(); });
elements.secondary.addEventListener("click", () => {
  if (mode === "report") notesPanel(true);
  else if (mode === "restart") pause();
  else if (mode === "pause") {
    card("restart", "Tape transport · Rewind", "Restart this run?", "Restarting will reset your decisions and share price.", "Restart tape", orientation, true);
  }
});
elements["dossier-close"].addEventListener("click", closeDossier);
elements.notes.addEventListener("click", () => {
  if (mode === "play") {
    if (overlay) closeDossier();
    else notesPanel();
  }
});
elements.pause.addEventListener("click", () => (mode === "pause" ? resume() : pause()));
window.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === "Escape") {
    if (overlay) closeDossier();
    else if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "restart") pause();
    return;
  }
  if (mode !== "play") return;
  if (event.code === "KeyN" && !event.repeat && !event.target.matches?.("input, textarea, select")) {
    if (overlay) closeDossier();
    else notesPanel();
    return;
  }
  if (overlay) {
    if (event.code === "Tab") {
      const focusable = [...elements.dossier.querySelectorAll("button:not(:disabled), input, select, textarea")];
      const first = focusable[0], last = focusable.at(-1);
      if (document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    return;
  }
  if (event.target.closest?.("button, summary, input")) return;
  if (movementKeys.has(event.code)) {
    event.preventDefault();
    if (!keys.size) chargeSteps(room);
    keys.add(event.code);
  } else if (event.code === "KeyE" && !event.repeat) {
    event.preventDefault();
    interact();
  }
});
window.addEventListener("keyup", event => { keys.delete(event.code); });
window.addEventListener("blur", () => {
  keys.clear();
  if (mode === "play") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "play") pause();
});
requestAnimationFrame(frame);
