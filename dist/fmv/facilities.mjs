import { advance, createRoom, missingEvidence, money, newRun, readSource, sign, signedMoney, terminalRequirements } from "../game.mjs?v=2";
import { assets, callLog } from "./maintenance.mjs?v=2";
import { facilities, purchasing } from "./departments.mjs?v=5";
import { inventoryLots, offeredModels } from "./inventory.mjs";
import { followupAsked, pauseConversation, playConversation, setConversation } from "./scene.mjs?v=10";

const get = id => document.getElementById(id);
const route = new URLSearchParams(location.search);
const startsInPurchasing = route.get("department") === "purchasing";
const startsWithOrientation = route.get("orientation") === "1" && !startsInPurchasing;
const run = newRun();
let room = createRoom(run);
let chapter = facilities;
const entrance = get("entrance");
const orientationTape = get("orientation-tape");
const orientationPlay = get("orientation-play");
const orientationTranscript = get("orientation-transcript");
const orientationCaptions = get("orientation-cc");
const orientationCaption = get("orientation-caption");
const orientationTrack = orientationTape.textTracks[0];
const followup = get("followup");
const officeIdle = get("office-idle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const workspace = get("scene-workspace");
const playerMenu = get("player-menu");
const menuToggle = get("player-menu-toggle");
const menuPanel = get("player-menu-panel");
const fullscreenButton = get("fullscreen");
const fullscreenStatus = get("fullscreen-status");
const fullscreenTarget = document.documentElement;
const postIt = get("post-it");
const postItText = get("post-it-text");
const postItButtons = document.querySelectorAll("[data-post-it]");
const coveragePicker = get("coverage-picker");
const coverageForm = get("coverage-form");
const coverageFeedback = get("coverage-feedback");
const decisionForm = get("decision-form");
const signButton = get("sign-decision");
const caseStatus = get("case-status");
const views = {
  orientation: [get("orientation-view"), get("orientation-actions")],
  entrance: [get("entrance-view"), get("entrance-actions")],
  office: [get("office-view")],
  records: [get("records-view"), get("records-actions")],
  conversation: [get("conversation-view"), get("conversation-actions")],
  terminal: [get("terminal-view"), get("terminal-actions")],
};
const paperDialogs = [...document.querySelectorAll(".paper-dialog")];
const paperHotspots = document.querySelectorAll("[data-source]");
let currentView = "entrance";
let terminalReturnView = "office";
let coverageSolved = false;
let postItOpen = false;
let controlsTimeout;

function nextStep() {
  const consulted = room.reviewed.has(0);
  const readRecord = room.reviewed.has(1) || room.reviewed.has(2);
  if (currentView === "orientation") return "Watch the orientation tape before visiting Facilities.";
  if (currentView === "entrance") return chapter.entryHint;
  if (currentView === "conversation") {
    if (followupAsked && consulted) {
      return followup.hidden ? "Return to the office when you’re ready." : "You’ll return to the office when " + chapter.staff + "’s reply ends.";
    }
    return consulted
      ? "Ask a follow-up or return to the office."
      : "Listen to " + chapter.staff + " or read the transcript.";
  }
  if (currentView === "terminal") {
    if (!coveragePicker.hidden) return chapter.picker.instruction;
    if (coverageSolved && get("targeted-decision").checked) return chapter.picker.verified + " Sign the decision when you’re ready.";
    return consulted && readRecord
      ? chapter.signHint
      : "Check the terminal for what you need before signing.";
  }
  if (currentView === "records") {
    if (!readRecord) return "Open either record to meet the paperwork requirement.";
    if (!consulted) return "Paperwork reviewed. Talk to " + chapter.staff + " before filing a decision.";
    if (!coverageSolved) return chapter.recordsHint;
  } else {
    if (!consulted) return chapter.officeHint;
    if (!readRecord) return "Inspect the records on " + chapter.staff + "’s desk. You need to read at least one before signing.";
    if (!coverageSolved) return chapter.puzzleHint;
  }
  return chapter.picker.verified + " Open the decision terminal to choose and sign.";
}

function updateCaseStatus() {
  caseStatus.hidden = Boolean(room.outcome);
  if (!room.outcome) caseStatus.textContent = nextStep();
}

function review(index) {
  if (room.reviewed.has(index)) return;
  readSource(room, index, { chargeReview: false });
  updateCaseStatus();
}

function updateOfficeIdle() {
  if (currentView !== "office" || room.outcome || reducedMotion.matches) {
    officeIdle.pause();
    return;
  }
  officeIdle.play().catch(() => {
    if (officeIdle.paused) officeIdle.classList.remove("is-playing");
  });
}

function updatePostIt() {
  const openPaper = paperDialogs.find(dialog => dialog.open);
  const host = openPaper ? openPaper.querySelector(".paper-spread") : workspace;
  if (postIt.parentElement !== host) host.append(postIt);
  postIt.hidden = !postItOpen || (!openPaper && currentView !== "records" && currentView !== "terminal");
  for (const button of postItButtons) button.setAttribute("aria-expanded", String(!postIt.hidden));
}

function showPlaybackControls() {
  if (currentView !== "conversation") return;
  workspace.dataset.controls = "";
  clearTimeout(controlsTimeout);
  controlsTimeout = setTimeout(() => delete workspace.dataset.controls, 1800);
}

function setMenuOpen(open) {
  menuPanel.hidden = !open;
  menuToggle.setAttribute("aria-expanded", String(open));
}

function showView(view, focusId) {
  currentView = view;
  for (const [name, elements] of Object.entries(views)) {
    for (const element of elements) element.hidden = name !== view;
  }
  updateCaseStatus();
  updateOfficeIdle();
  updatePostIt();
  showPlaybackControls();
  if (menuPanel.hidden) get(focusId).focus({ preventScroll: true });
}

function enterOffice() {
  if (currentView !== "entrance") return;
  entrance.pause();
  showView("office", "office-view");
}

function finishOrientation() {
  if (currentView !== "orientation") return;
  orientationTape.pause();
  orientationTranscript.open = false;
  showView("entrance", "enter");
}

function playOrientation() {
  orientationTranscript.open = false;
  orientationTape.play().catch(error => {
    if (currentView !== "orientation") return;
    if (orientationTape.error) showOrientationTranscript();
    else if (error.name !== "AbortError") orientationPlay.focus({ preventScroll: true });
  });
}

function showOrientationTranscript() {
  if (currentView !== "orientation") return;
  orientationPlay.hidden = true;
  orientationCaptions.hidden = true;
  orientationCaption.hidden = true;
  orientationTranscript.open = true;
}

function leaveConversation() {
  pauseConversation();
  showView("office", "talk");
}

function openTerminal() {
  if (currentView !== "terminal") terminalReturnView = currentView;
  get("terminal-return-label").textContent = terminalReturnView === "records" ? "Back to records" : "Back to office";
  updateDecision();
  showView("terminal", "terminal-heading");
}

function showPaper(dialog) {
  dialog.showModal();
  updatePostIt();
  dialog.querySelector(".record-body").scrollTop = 0;
  get(dialog.getAttribute("aria-labelledby")).focus({ preventScroll: true });
}

function openCoveragePicker() {
  coverageFeedback.textContent = room.reviewed.has(1) && room.reviewed.has(2)
    ? "" : chapter.picker.bothRecords;
  decisionForm.inert = true;
  coveragePicker.hidden = false;
  coverageForm.querySelector(".terminal-content").scrollTop = 0;
  if (postItText.value.trim()) postItOpen = true;
  updatePostIt();
  updateCaseStatus();
  workspace.scrollIntoView({ block: "nearest" });
  get("coverage-picker-title").focus({ preventScroll: true });
}

function closeCoveragePicker() {
  const targeted = get("targeted-decision");
  if (!coverageSolved) targeted.checked = false;
  coveragePicker.hidden = true;
  decisionForm.inert = false;
  updateDecision();
  updateCaseStatus();
  targeted.focus({ preventScroll: true });
}

function populateTable(id, entries) {
  const body = get(id);
  for (const entry of entries) {
    const row = body.insertRow();
    for (const value of entry) row.insertCell().textContent = value;
  }
}

function populateCoverage() {
  const grid = get("asset-choices");
  grid.replaceChildren();
  for (const [tag] of chapter.picker.items) {
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.name = "asset";
    box.value = tag;
    label.append(box, tag);
    grid.append(label);
  }
}

function updateCoverageCount() {
  const marked = coverageForm.querySelectorAll("input:checked").length;
  get("coverage-count").textContent = marked + " of " + chapter.picker.count + " marked";
}

function populateDecision() {
  const panel = get("decision-options");
  panel.replaceChildren();
  for (const [index, option] of room.file.options.entries()) {
    const label = document.createElement("label");
    label.className = "decision-option";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "decision";
    radio.value = index;
    if (option.flag === chapter.selectiveFlag) radio.id = "targeted-decision";
    const title = document.createElement("span");
    title.textContent = option.name;
    const reason = document.createElement("small");
    reason.id = "decision-reason-" + index;
    radio.setAttribute("aria-describedby", reason.id);
    label.append(radio, title, reason);
    panel.append(label);
  }
}

function optionRestriction(option) {
  const missing = missingEvidence(room, option);
  if (missing.length) return "Required: " + missing.join(", ");
  if (option.flag === chapter.selectiveFlag && !coverageSolved) return chapter.picker.restriction;
  return "";
}

function updateDecision() {
  const requirements = terminalRequirements(room);
  get("decision-requirements").textContent = requirements.join(" ");
  for (const radio of decisionForm.querySelectorAll("input")) {
    const option = room.file.options[Number(radio.value)];
    const targeted = option.flag === chapter.selectiveFlag;
    const restriction = optionRestriction(option);
    radio.disabled = requirements.length > 0 || (!targeted && Boolean(restriction));
    get(radio.getAttribute("aria-describedby")).textContent = targeted && coverageSolved ? chapter.picker.verified : restriction;
  }
  const selected = decisionForm.querySelector("input:checked:not(:disabled)");
  signButton.disabled = !selected || Boolean(optionRestriction(room.file.options[Number(selected.value)]));
}

function showCompletion(previousPrice) {
  currentView = "complete";
  setMenuOpen(false);
  updateCaseStatus();
  updateOfficeIdle();
  updatePostIt();
  get("terminal-view").inert = true;
  get("terminal-actions").hidden = true;
  get("completion-department").textContent = room.file.department;
  get("next-department").hidden = chapter !== facilities;
  get("completion-decision").textContent = room.outcome.name;
  get("completion-result").textContent = room.outcome.result;
  get("completion-opening").textContent = money(previousPrice);
  get("completion-price").textContent = money(run.price);
  const change = run.price - previousPrice;
  const impact = get("completion-impact");
  impact.textContent = signedMoney(change) + " per share";
  impact.classList.toggle("loss", change < 0);
  get("completion").hidden = false;
  get("report-content").scrollTop = 0;
  get("completion-heading").focus({ preventScroll: true });
}

function loadChapter() {
  const { department, title, brief, sources } = room.file;
  get("department-name").textContent = department;
  get("department-case").textContent = title;
  get("assignment").textContent = chapter.assignment ?? brief;
  get("enter").textContent = "Enter " + department;
  get("talk").firstElementChild.textContent = sources[0].label;
  for (const button of paperHotspots) {
    const index = Number(button.dataset.source);
    button.dataset.document = chapter.documents[index - 1];
    button.firstElementChild.textContent = sources[index].label;
  }
  get("terminal-heading").textContent = chapter.decisionTitle;
  get("terminal-case").textContent = chapter.decisionName;
  get("decision-legend").textContent = chapter.decisionLegend;
  decisionForm.querySelector(".terminal-content").setAttribute("aria-label", chapter.decisionLegend);
  coverageForm.querySelector(".terminal-content").setAttribute("aria-label", chapter.picker.itemLabel);
  get("coverage-picker-title").textContent = chapter.picker.title;
  get("check-coverage").textContent = chapter.picker.apply;
  get("item-label").textContent = chapter.picker.itemLabel;
  populateCoverage();
  updateCoverageCount();
  populateDecision();
  updateDecision();
  updateCaseStatus();
}

function startPurchasing() {
  advance(run);
  room = createRoom(run);
  chapter = purchasing;
  coverageSolved = false;
  document.title = "Purchasing · Maximizing Shareholder Value";
  get("department-scene").classList.add("purchasing");
  officeIdle.classList.remove("is-playing");
  officeIdle.src = "media/purchasing-idle.mp4?v=2";
  entrance.poster = "media/purchasing-entry.jpg?v=4";
  entrance.src = "media/purchasing-entry.mp4?v=4";
  entrance.setAttribute("aria-label", "Entering the Purchasing office");
  get("office-image").src = "media/purchasing-office.jpg?v=3";
  get("office-image").alt = "Ken looks down at the inventory report in his hands, beside a CRT terminal and a tray of paperwork.";
  get("records-image").src = "media/purchasing-records.jpg";
  get("records-image").alt = "A folded inventory report, a fax, and a yellow notepad with a pen on the desk.";
  postItText.placeholder = "Model, bin tag…";
  setConversation(chapter.conversation);
  get("aging-copy").textContent = room.file.sources[2].text;
  get("purchasing-fax-note").hidden = !run.flags.has("maintenance-cut");
  populateTable("fax-models", offeredModels);
  populateTable("inventory-lots", inventoryLots);
  get("restart").textContent = startsInPurchasing ? "Restart Purchasing" : "Restart orientation";
  get("completion").hidden = true;
  get("terminal-view").inert = false;
  get("enter").disabled = false;
  get("skip-entrance").hidden = true;
  loadChapter();
  showView("entrance", "enter");
}

get("renewal-copy").textContent = "Full renewal is due this quarter. Partial renewal covers six high-volume machines at a higher rate per unit. Identify the covered units by asset tag when filing the renewal.";
get("log-copy").textContent = room.file.sources[2].text;
populateTable("vendor-schedule", assets);
populateTable("call-log", callLog);
function updateOrientationCaptions() {
  const text = Array.from(orientationTrack.activeCues ?? [], cue => cue.text).join("\n");
  orientationCaption.firstElementChild.textContent = text;
  orientationCaption.hidden = !text;
}

orientationTrack.addEventListener("cuechange", updateOrientationCaptions);
orientationCaptions.addEventListener("click", () => {
  const enabled = orientationCaptions.getAttribute("aria-pressed") !== "true";
  orientationCaptions.setAttribute("aria-pressed", String(enabled));
  orientationTrack.mode = enabled ? "hidden" : "disabled";
  updateOrientationCaptions();
});
orientationPlay.addEventListener("click", () => {
  if (orientationTape.paused) playOrientation();
  else orientationTape.pause();
});
orientationTape.addEventListener("play", () => { orientationPlay.textContent = "Pause"; });
orientationTape.addEventListener("pause", () => { orientationPlay.textContent = "Play"; });
orientationTape.addEventListener("ended", finishOrientation);
orientationTape.addEventListener("error", showOrientationTranscript);
orientationTranscript.addEventListener("toggle", () => {
  if (orientationTranscript.open) orientationTape.pause();
});
get("skip-orientation").addEventListener("click", finishOrientation);
workspace.addEventListener("pointermove", showPlaybackControls);
menuToggle.addEventListener("click", () => setMenuOpen(menuPanel.hidden));
document.addEventListener("click", event => {
  if (!menuPanel.hidden && !event.composedPath().includes(playerMenu)) setMenuOpen(false);
}, { capture: true });
playerMenu.addEventListener("keydown", event => {
  if (event.key !== "Escape" || menuPanel.hidden) return;
  event.preventDefault();
  setMenuOpen(false);
  menuToggle.focus({ preventScroll: true });
});
fullscreenButton.hidden = !document.fullscreenEnabled;
fullscreenButton.addEventListener("click", async () => {
  fullscreenStatus.hidden = true;
  menuToggle.focus({ preventScroll: true });
  try {
    if (document.fullscreenElement === fullscreenTarget) await document.exitFullscreen();
    else await fullscreenTarget.requestFullscreen();
  } catch {
    fullscreenStatus.textContent = "Full screen is unavailable in this window.";
    fullscreenStatus.hidden = false;
  }
});
document.addEventListener("fullscreenchange", () => {
  fullscreenButton.textContent = document.fullscreenElement === fullscreenTarget ? "Exit full screen" : "Full screen";
});
officeIdle.addEventListener("playing", () => officeIdle.classList.add("is-playing"));
officeIdle.addEventListener("error", () => officeIdle.classList.remove("is-playing"));
reducedMotion.addEventListener("change", updateOfficeIdle);
get("enter").addEventListener("click", () => {
  get("enter").disabled = true;
  get("skip-entrance").hidden = false;
  get("skip-entrance").focus();
  entrance.play().catch(enterOffice);
});
get("skip-entrance").addEventListener("click", enterOffice);
entrance.addEventListener("ended", enterOffice);
entrance.addEventListener("error", () => {
  if (get("enter").disabled) enterOffice();
});
get("look-at-records").addEventListener("click", () => showView("records", "leave-records"));
get("leave-records").addEventListener("click", () => showView("office", "look-at-records"));
get("talk").addEventListener("click", () => {
  showView("conversation", "leave-conversation");
  playConversation();
});
get("leave-conversation").addEventListener("click", leaveConversation);
followup.addEventListener("ended", () => {
  if (currentView === "conversation" && !followup.hidden) leaveConversation();
});
get("conversation-view").addEventListener("consulted", () => review(0));
get("conversation-view").addEventListener("followup-asked", updateCaseStatus);
for (const button of document.querySelectorAll("[data-terminal]")) {
  button.addEventListener("click", openTerminal);
}
get("leave-terminal").addEventListener("click", () => {
  if (!coveragePicker.hidden) closeCoveragePicker();
  showView(terminalReturnView, terminalReturnView === "records" ? "records-terminal" : "terminal");
});
for (const button of paperHotspots) {
  button.addEventListener("click", () => {
    review(Number(button.dataset.source));
    showPaper(get(button.dataset.document + "-dialog"));
  });
}
for (const button of postItButtons) {
  button.addEventListener("click", () => {
    postItOpen = button.dataset.postIt === "open" || !postItOpen;
    updatePostIt();
    if (postItOpen) postItText.focus({ preventScroll: true });
  });
}
for (const dialog of paperDialogs) dialog.addEventListener("close", updatePostIt);
get("cancel-coverage").addEventListener("click", closeCoveragePicker);
coveragePicker.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  event.preventDefault();
  closeCoveragePicker();
});
coverageForm.addEventListener("change", () => {
  updateCoverageCount();
  if (room.reviewed.has(1) && room.reviewed.has(2)) coverageFeedback.textContent = "";
});
coverageForm.addEventListener("submit", event => {
  event.preventDefault();
  if (coverageSolved) return;
  if (!room.reviewed.has(1) || !room.reviewed.has(2)) {
    coverageFeedback.textContent = chapter.picker.bothRecords;
    return;
  }
  const tags = new Set(new FormData(coverageForm).getAll("asset"));
  if (tags.size !== chapter.picker.count) {
    coverageFeedback.textContent = chapter.picker.wrongCount;
    return;
  }
  if (!chapter.picker.matches(tags)) {
    coverageFeedback.textContent = chapter.picker.mismatch;
    return;
  }
  coverageSolved = true;
  closeCoveragePicker();
});
decisionForm.addEventListener("change", event => {
  updateDecision();
  if (event.target.id === "targeted-decision" && !coverageSolved) openCoveragePicker();
  else updateCaseStatus();
});
decisionForm.addEventListener("submit", event => {
  event.preventDefault();
  const choice = decisionForm.querySelector("input:checked:not(:disabled)");
  if (!choice) return;
  const index = Number(choice.value);
  const previousPrice = run.price;
  if (!optionRestriction(room.file.options[index]) && sign(room, index)) showCompletion(previousPrice);
});
get("next-department").addEventListener("click", () => {
  if (chapter === facilities && room.outcome) startPurchasing();
});
get("restart").addEventListener("click", () => location.reload());

if (startsInPurchasing) startPurchasing();
else {
  loadChapter();
  if (startsWithOrientation) {
    get("restart").textContent = "Restart orientation";
    showView("orientation", "skip-orientation");
    playOrientation();
  }
}
