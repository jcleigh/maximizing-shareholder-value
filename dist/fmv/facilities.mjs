import { advance, createRoom, missingEvidence, modules, money, newRun, readSource, resolveTriage, sign, signedMoney, terminalRequirements, triage } from "../game.mjs?v=6";
import { assets, callLog } from "./maintenance.mjs?v=3";
import { facilities, purchasing, serviceDesk, personnel, operations } from "./departments.mjs?v=30";
import { inventoryLots, offeredModels } from "./inventory.mjs?v=2";
import { followupAsked, pauseConversation, playConversation, setConversation } from "./scene.mjs?v=20";
import { createDispatchDetour } from "./dispatch-outage.mjs?v=29";
import { bindCaptions } from "./caption-settings.mjs?v=2";
import { createShiftBoard } from "./shift-board.mjs?v=2";
import { createReleaseChecklist, releaseCartons } from "./release-checklist.mjs?v=2";
import { reassignTags, reliefSchedule } from "./puzzle-clues.mjs";
import { createSceneAmbience } from "./scene-ambience.mjs";
import { createCampaign } from "./campaign.mjs?v=53";
import { departmentClips, nextInvestigation } from "./campaign-content.mjs?v=24";
import { walkToDoor } from "./entrance-motion.mjs?v=3";
import { beginInvestigation, hasManualSaves, loadSave, packRun, recordDeparture, saveSlots, signedCase, unpackRun, writeSave } from "./campaign-state.mjs?v=6";
import { captureSaveThumbnail, createSaveSlotPicker, slotResumeQuery } from "./save-slot-picker.mjs";

const get = id => document.getElementById(id);
const route = new URLSearchParams(location.search);
const staticMode = route.get("presentation") === "static";
const playtest = staticMode || route.has("playtest");
document.body.classList.toggle("static-playtest", staticMode);
const chapters = [facilities, purchasing, serviceDesk, personnel, operations];
const cases = modules.flatMap(module => module.cases);
const requestedDepartment = route.get("department");
const startsInIt = requestedDepartment === "it";
const boardroomTest = requestedDepartment === "boardroom";
const creditsTest = requestedDepartment === "credits";
const hrTest = requestedDepartment === "hr-records";
const campaignTestKey = requestedDepartment === "boardroom-case" ? "boardroom" : requestedDepartment;
const campaignTestRoom = Object.keys(departmentClips).find(id => departmentClips[id].key === campaignTestKey);
const campaignTest = requestedDepartment === "campaign" || hrTest || Boolean(campaignTestRoom);
const campaignRun = !requestedDepartment && (route.has("orientation") || route.has("resume"));
const resume = route.get("resume");
const resumeSlot = saveSlots.find(slot => String(slot) === resume);
const resumed = campaignRun && resume !== null ? loadSave({ playtest, manual: resume === "manual", slot: resumeSlot }) : null;
const firstChapter = Math.max(0, chapters.findIndex(entry => entry.key === (startsInIt ? "service-desk" : requestedDepartment)));
const run = resumed ? unpackRun(resumed.run) : newRun();
const vendorSchedule = reassignTags(assets, run.puzzleSeed, "maintenance-assets");
const agingReport = reassignTags(inventoryLots, run.puzzleSeed, "inventory-bins");
const schedule = reliefSchedule(run.puzzleSeed);
const cartons = releaseCartons(run.puzzleSeed);
const pickerRecords = { [facilities.key]: vendorSchedule, [purchasing.key]: agingReport };
const campaignRecords = resumed ? resumed.records : [];
let campaignState = resumed?.story ?? null;
let openingPrice = run.price;
let decisionChange = 0;
let room = resumed ? null : createRoom(run);
let chapter = facilities;
let chapterIndex = 0;
let runCaseIndex = resumed?.chapterProgress?.index ?? resumed?.completedChapter ?? 0;
const entrance = get("entrance");
const orientationTape = get("orientation-tape");
const orientationPlay = get("orientation-play");
const orientationTranscript = get("orientation-transcript");
const orientationCaptions = get("orientation-cc");
const orientationCaption = get("orientation-caption");
const orientationTrack = orientationTape.textTracks[0];
const followup = get("followup");
const officeIdle = get("office-idle");
const recordsImage = get("records-image");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const workspace = get("scene-workspace");
const playerMenu = get("player-menu");
const menuToggle = get("player-menu-toggle");
const menuPanel = get("player-menu-panel");
const saveGame = get("save-game");
const loadGame = get("load-game");
const saveStatus = get("campaign-save-status");
const fullscreenButton = get("fullscreen");
const fullscreenStatus = get("fullscreen-status");
const fullscreenTarget = document.documentElement;
const postIt = get("post-it");
const campaignNotes = get("campaign-notes");
const postItText = get("post-it-text");
const postItButtons = document.querySelectorAll("[data-post-it]");
const coveragePicker = get("coverage-picker");
const coverageForm = get("coverage-form");
const coverageFeedback = get("coverage-feedback");
const decisionForm = get("decision-form");
const routingForm = get("routing-form");
const signButton = get("sign-decision");
const caseStatus = get("case-status");
const views = {
  orientation: [get("orientation-view"), get("orientation-actions")],
  entrance: [get("entrance-view"), get("entrance-actions")],
  office: [get("office-view")],
  records: [get("records-view"), get("records-actions")],
  conversation: [get("conversation-view"), get("conversation-actions")],
  terminal: [get("terminal-view"), get("terminal-actions")],
  "shift-board": [get("shift-board-view"), get("shift-board-actions")],
  "release-checklist": [get("release-checklist-view"), get("release-checklist-actions")],
  campaign: [get("campaign-view")],
  "dispatch-failure": [get("dispatch-failure-view")],
  "outage-conversation": [get("outage-conversation-view"), get("outage-actions")],
  "it-entrance": [get("it-entrance-view"), get("it-entrance-actions")],
  "it-office": [get("it-office-view"), get("it-office-actions")],
  "it-conversation": [get("it-conversation-view"), get("it-conversation-actions")],
  "it-panel": [get("it-panel-view"), get("it-panel-actions")],
};
const paperDialogs = [...document.querySelectorAll(".paper-dialog")];
const paperHotspots = document.querySelectorAll("[data-source]");
let currentView = "entrance";
let campaignConversation;
let terminalReturnView = "office";
let stationReturnView = "office";
let puzzleSolved = false;
let routingChange = 0;
let postItOpen = false;
let controlsTimeout;
let saveNoticeTimeout;
let autosaveFailed = false;
let onEnterOffice = null;
let skipStillEntrance;
let autosaveReady = false;
const opening = get("opening");
const dockAmbience = createSceneAmbience({
  url: "media/operations-dock-hum.wav",
  canPlay() {
    if (staticMode || chapter !== operations || opening.muted) return false;
    if (currentView === "conversation") return opening.ended && !opening.hidden;
    return ["office", "records", "terminal", "release-checklist"].includes(currentView);
  },
});
const detour = createDispatchDetour({
  showView, showPaper, staticMode, puzzleSeed: run.puzzleSeed, onProgress: saveCheckpoint,
  approachServiceDesk(arrive) {
    onEnterOffice = arrive;
    entrance.currentTime = 0;
    get("enter").disabled = false;
    get("skip-entrance").hidden = true;
    showView("entrance", "enter");
  },
  returnToServiceDesk() {
    showView("office", "office-view");
  },
});
const shiftBoard = createShiftBoard({
  view: get("shift-board-view"), schedule,
  getRequirements() {
    if (!room.reviewed.has(0)) return "Talk to Rita about the handoff before checking the schedule.";
    if (!room.reviewed.has(1) || !room.reviewed.has(2)) return "Read the payroll sheet and call-volume printout before checking the schedule.";
    return "";
  },
  onVerified() {
    puzzleSolved = true;
    updateCaseStatus();
    saveCheckpoint();
  },
});
const releaseChecklist = createReleaseChecklist({
  form: get("release-checklist-form"), cartons,
  getRequirements() {
    if (!room.reviewed.has(0)) return "Talk to Luis about the sample batch before verifying it.";
    if (!room.reviewed.has(1) || !room.reviewed.has(2)) return "Read the shipping manifest and inspect the carton labels before verifying the batch.";
    return "";
  },
  onVerified() {
    puzzleSolved = true;
    updateCaseStatus();
    saveCheckpoint();
  },
});

function chapterPuzzle() {
  return chapter.picker ?? chapter.schedule ?? chapter.release;
}

function nextStep() {
  if (currentView === "campaign") return "";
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
  if (chapter === serviceDesk) {
    const detourHint = detour.hint(currentView);
    if (detourHint) return detourHint;
    if (!consulted) return "Talk to Sandra about the two incoming calls.";
    if (!dispatchRecordsRead()) return "Read the backup quote and client service agreement before routing the technician.";
    return room.routing ? chapter.signHint : "Use the computer to send the available technician to one branch.";
  }
  const puzzle = chapterPuzzle();
  if (currentView === "shift-board") {
    return puzzleSolved ? chapter.signHint : "Use the payroll and call-volume records to place both crews.";
  }
  if (currentView === "release-checklist") {
    return puzzleSolved ? chapter.signHint : "Compare the serials and check the handoff before stamping each carton.";
  }
  if (currentView === "terminal") {
    if (!coveragePicker.hidden) return chapter.picker.instruction;
    if (puzzleSolved && get("targeted-decision").checked) return puzzle.verified + " Sign the decision when you’re ready.";
    return consulted && readRecord
      ? chapter.signHint
      : "Check the terminal for what you need before signing.";
  }
  if (currentView === "records") {
    if (!readRecord) return "Open either record to meet the paperwork requirement.";
    if (!consulted) return "Paperwork reviewed. Talk to " + chapter.staff + " before filing a decision.";
    if (!puzzleSolved) return chapter.recordsHint;
  } else {
    if (!consulted) return chapter.officeHint;
    if (!readRecord) return "Inspect the records on " + chapter.staff + "’s desk. You need to read at least one before signing.";
    if (!puzzleSolved) return chapter.puzzleHint;
  }
  return puzzle.verified + " Open the decision terminal to choose and sign.";
}

function updateCaseStatus() {
  caseStatus.hidden = inCampaign() || Boolean(room?.outcome);
  if (!caseStatus.hidden) caseStatus.textContent = nextStep();
}

function review(index) {
  if (room.reviewed.has(index)) return;
  readSource(room, index, { chargeReview: false });
  updateCaseStatus();
  saveCheckpoint();
}

function updateOfficeIdle() {
  if (staticMode || currentView !== "office" || room.outcome || reducedMotion.matches) {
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
  const supportsNotes = ["records", "terminal", "shift-board", "release-checklist", "it-office", "it-panel", "campaign"].includes(currentView) &&
    get("campaign-credits").hidden && !get("campaign-view").inert && !get("campaign-view").hasAttribute("data-entrance");
  postIt.hidden = !postItOpen || (!openPaper && !supportsNotes);
  for (const button of postItButtons) button.setAttribute("aria-expanded", String(!postIt.hidden));
}

function showPlaybackControls() {
  if (!views[visibleView()]?.some(element => element.classList.contains("conversation-extras"))) return;
  workspace.dataset.controls = "";
  clearTimeout(controlsTimeout);
  controlsTimeout = setTimeout(() => delete workspace.dataset.controls, 1800);
}

function setMenuOpen(open) {
  menuPanel.hidden = !open;
  menuToggle.setAttribute("aria-expanded", String(open));
}

function inCampaign() {
  return currentView === "campaign" || currentView === "campaign-conversation";
}

function visibleView() {
  return currentView === "campaign-conversation" ? "conversation" : currentView;
}

function showView(view, focusId) {
  currentView = view;
  if (view !== "campaign") campaignNotes.hidden = true;
  for (const [name, elements] of Object.entries(views)) {
    for (const element of elements) element.hidden = name !== visibleView();
  }
  updateCaseStatus();
  updateOfficeIdle();
  updatePostIt();
  detour.updateAmbience();
  dockAmbience.update();
  showPlaybackControls();
  if (menuPanel.hidden) get(focusId).focus({ preventScroll: true });
  if (!inCampaign()) saveCheckpoint();
}

function enterOffice() {
  if (currentView !== "entrance") return;
  entrance.pause();
  if (onEnterOffice) {
    const arrive = onEnterOffice;
    onEnterOffice = null;
    arrive();
    return;
  }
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
  orientationTape.hidden = true;
  get("orientation-still").hidden = false;
  orientationPlay.hidden = true;
  orientationCaptions.hidden = true;
  orientationCaption.hidden = true;
  orientationTranscript.open = true;
}

function showOrientation() {
  get("restart").textContent = "Restart orientation";
  showView("orientation", "skip-orientation");
  if (staticMode) {
    const start = get("skip-orientation");
    start.textContent = "Start assignment";
    start.setAttribute("aria-label", "Start assignment in Facilities");
    showOrientationTranscript();
  } else {
    orientationTape.src = "media/orientation.mp4?v=3";
    orientationTape.querySelector("track").src = "media/orientation.vtt";
    playOrientation();
  }
}

function leaveConversation(completed = false) {
  pauseConversation();
  if (campaignConversation) {
    const { onReturn, onEnded } = campaignConversation;
    campaignConversation = null;
    setConversationDestination("office");
    showView("campaign", "campaign-view");
    (completed && onEnded ? onEnded : onReturn)();
  } else {
    showView("office", "talk");
  }
}

function setConversationDestination(destination) {
  const back = get("leave-conversation");
  back.setAttribute("aria-label", "Back to " + destination);
  back.querySelector(".back-destination").textContent = " to " + destination;
}

function playCampaignDialogue(config, callbacks) {
  campaignConversation = callbacks;
  setConversationDestination(callbacks.backTo ?? "office");
  setConversation(config, { alreadyAsked: callbacks.alreadyAsked });
  showView("campaign-conversation", "leave-conversation");
  playConversation();
}

function openTerminal() {
  if (currentView !== "terminal") terminalReturnView = currentView;
  get("terminal-return-label").textContent = terminalReturnView === "records" ? "Back to records" : "Back to office";
  updateDecision();
  showView("terminal", "terminal-heading");
}

function openStation(station) {
  stationReturnView = currentView;
  get(station + "-return-label").textContent = currentView === "terminal" ? "Back to terminal" : "Back to office";
  showView(station, station + "-title");
}

function closeStation(station) {
  if (stationReturnView === "terminal") {
    if (!puzzleSolved) get("targeted-decision").checked = false;
    updateDecision();
    showView("terminal", "targeted-decision");
  } else {
    showView("office", "open-" + station);
  }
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
  if (!puzzleSolved) targeted.checked = false;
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
  for (const [tag] of pickerRecords[chapter.key]) {
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.name = "asset";
    box.value = tag;
    label.append(box, tag);
    grid.append(label);
  }
}

function dispatchRecordsRead() {
  return room.reviewed.has(1) && room.reviewed.has(2);
}

function routingRequirements() {
  const requirements = [];
  if (!room.reviewed.has(0)) requirements.push("Speak to Sandra at the dispatch desk.");
  if (!dispatchRecordsRead()) requirements.push("Review the backup quote and the service agreement.");
  return requirements;
}

function updateRouting() {
  const pending = chapter === serviceDesk && !room.routing;
  routingForm.hidden = !pending;
  decisionForm.hidden = pending;
  const summary = get("routing-summary");
  summary.hidden = !room.routing;
  summary.textContent = room.routing?.result ?? "";
  if (!pending) return;
  const requirements = routingRequirements();
  get("routing-requirements").textContent = requirements.join(" ");
  get("dispatch-restored").hidden = !detour.restored;
  get("routing-options").disabled = requirements.length > 0;
  get("page-technician").disabled = requirements.length > 0 || !routingForm.querySelector("input:checked");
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
  if (option.flag === chapter.selectiveFlag && !puzzleSolved) return chapterPuzzle().restriction;
  return "";
}

function updateDecision() {
  updateRouting();
  const requirements = terminalRequirements(room);
  get("decision-requirements").textContent = requirements.join(" ");
  for (const radio of decisionForm.querySelectorAll("input")) {
    const option = room.file.options[Number(radio.value)];
    const targeted = option.flag === chapter.selectiveFlag;
    const restriction = optionRestriction(option);
    radio.disabled = requirements.length > 0 || (!targeted && Boolean(restriction));
    get(radio.getAttribute("aria-describedby")).textContent = targeted && puzzleSolved ? chapterPuzzle().verified : restriction;
  }
  const selected = decisionForm.querySelector("input:checked:not(:disabled)");
  signButton.disabled = !selected || Boolean(optionRestriction(room.file.options[Number(selected.value)]));
}

function reportEvents(notices, routing, routeImpact) {
  const report = get("completion-events");
  const events = notices.map(notice => ({ name: notice.reason, change: notice.change, result: notice.text }));
  if (routing) events.push({ name: routing.name, change: routeImpact, result: routing.result });
  report.hidden = !events.length;
  report.replaceChildren();
  for (const event of events) {
    const row = document.createElement("div");
    row.className = "report-decision";
    const name = document.createElement("h3");
    name.textContent = event.name;
    const amount = document.createElement("span");
    amount.className = "report-impact";
    amount.classList.toggle("loss", event.change < 0);
    amount.textContent = signedMoney(event.change) + " per share";
    const result = document.createElement("p");
    result.textContent = event.result;
    row.append(name, amount, result);
    report.append(row);
  }
}

function showEarningsReport({ department, opening, closing, option, change, notices, routing, routeImpact, nextLabel, onContinue }) {
  setMenuOpen(false);
  get("completion-department").textContent = department;
  const next = get("next-department");
  next.hidden = !nextLabel;
  next.textContent = nextLabel;
  next.onclick = onContinue;
  get("completion-decision").textContent = option.name;
  get("completion-result").textContent = option.result;
  get("completion-opening").textContent = money(opening);
  get("completion-price").textContent = money(closing);
  reportEvents(notices, routing, routeImpact);
  const impact = get("completion-impact");
  impact.textContent = signedMoney(change) + " per share";
  impact.classList.toggle("loss", change < 0);
  get("completion").hidden = false;
  get("report-content").scrollTop = 0;
  get("completion-heading").focus({ preventScroll: true });
}

function showCompletion(previousPrice) {
  currentView = "complete";
  dockAmbience.stop();
  updateCaseStatus();
  updateOfficeIdle();
  updatePostIt();
  get("terminal-view").inert = true;
  get("terminal-actions").hidden = true;
  const upcoming = chapters[chapterIndex + 1];
  decisionChange = run.price - previousPrice;
  showEarningsReport({
    department: room.file.department, opening: openingPrice, closing: run.price,
    option: room.outcome, change: decisionChange, notices: room.notices, routing: room.routing, routeImpact: routingChange,
    nextLabel: upcoming ? "Continue to " + cases.find(file => file.id === upcoming.caseId).department :
      campaignState ? "Return to your office" : "",
    onContinue() {
      if (!room.outcome) return;
      if (upcoming) startChapter(chapterIndex + 1);
      else if (campaignState) launchCampaign();
    },
  });
  saveCheckpoint();
}

function loadChapter(progress) {
  const { department, title, brief, sources } = room.file;
  setChapterPresentation(department, progress?.followupAsked);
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
  get("terminal-view").classList.toggle("mainframe", Boolean(chapter.mainframe));
  get("terminal-case").textContent = chapter.decisionName;
  get("decision-legend").textContent = chapter.decisionLegend;
  decisionForm.querySelector(".terminal-content").setAttribute("aria-label", chapter.decisionLegend);
  if (chapter.picker) {
    coverageForm.querySelector(".terminal-content").setAttribute("aria-label", chapter.picker.itemLabel);
    get("coverage-picker-title").textContent = chapter.picker.title;
    get("check-coverage").textContent = chapter.picker.apply;
    get("item-label").textContent = chapter.picker.itemLabel;
    populateCoverage();
    updateCoverageCount();
  }
  populateDecision();
  if (chapter === serviceDesk) restoreSelection(routingForm, progress?.routingChoice);
  restoreSelection(decisionForm, progress?.decisionChoice);
  updateDecision();
  updateCaseStatus();
}

function restoreSelection(form, value) {
  for (const input of form.querySelectorAll('input[type="radio"]')) input.checked = input.value === value;
}

function setChapterPresentation(department, alreadyAsked) {
  const { media, conversation } = chapter;
  const entryVersion = media.entryVersion ? "?v=" + media.entryVersion : "";
  const entryImage = "media/" + media.entrance + ".jpg" + entryVersion;
  const entranceStill = get("entrance-still");
  entranceStill.hidden = !staticMode;
  entrance.hidden = staticMode;
  officeIdle.classList.remove("is-playing");
  if (staticMode) {
    entranceStill.src = entryImage;
    entranceStill.alt = "Outside the " + department + " office";
  } else {
    entrance.poster = entryImage;
    entrance.src = "media/" + media.entrance + ".mp4" + entryVersion;
    entrance.setAttribute("aria-label", "Entering the " + department + " office");
    officeIdle.src = media.idle;
  }
  get("office-image").src = media.office;
  get("office-image").alt = media.officeAlt;
  recordsImage.src = media.records;
  recordsImage.alt = media.recordsAlt;
  setConversation(staticMode ? {
    ...conversation, idle: undefined, introductionMedia: undefined, replyMedia: undefined,
  } : conversation, { alreadyAsked });
}

function startChapter(index, progress) {
  chapterIndex = index;
  chapter = chapters[index];
  const nextCaseIndex = cases.findIndex(file => file.id === chapter.caseId);
  while (runCaseIndex < nextCaseIndex) {
    advance(run);
    runCaseIndex += 1;
  }
  openingPrice = progress?.openingPrice ?? run.price;
  room = progress ? {
    run, file: cases[nextCaseIndex], notices: progress.notices, reviewed: new Set(progress.reviewed),
    outcome: progress.outcome, routing: progress.routing,
  } : createRoom(run);
  puzzleSolved = progress?.puzzleSolved ?? false;
  routingChange = progress?.routingChange ?? 0;
  const { department } = room.file;
  document.title = department + " · Maximizing Shareholder Value";
  const scene = get("department-scene");
  scene.classList.toggle("purchasing", chapter === purchasing);
  scene.classList.toggle("service-desk", chapter === serviceDesk);
  scene.classList.toggle("personnel", chapter === personnel);
  scene.classList.toggle("operations", chapter === operations);
  get("open-shift-board").hidden = !chapter.schedule;
  get("open-release-checklist").hidden = !chapter.release;
  postItText.placeholder = chapter.notesPrompt;
  const canceledMaintenance = run.flags.has("maintenance-cut");
  if (chapter === purchasing) {
    get("aging-copy").textContent = room.file.sources[2].text;
    get("purchasing-fax-note").hidden = !canceledMaintenance;
  } else if (chapter === serviceDesk) {
    get("backup-copy").textContent = room.file.sources[1].text;
    get("sla-copy").textContent = room.file.sources[2].text;
    get("dispatch-coverage").textContent = canceledMaintenance ? triage.uncovered : triage.covered;
    get("dispatch-notices").hidden = !room.notices.length;
    get("dispatch-notice-list").replaceChildren();
    for (const notice of room.notices) {
      const item = document.createElement("li");
      item.textContent = notice.text;
      get("dispatch-notice-list").append(item);
    }
  } else if (chapter === personnel) {
    shiftBoard.reset();
    get("shift-dispatch-note").hidden = !run.flags.has("desk-cut");
  } else if (chapter === operations) {
    const lateHandoff = run.flags.has("shift-cut");
    releaseChecklist.reset({ missingHandoff: lateHandoff });
    get("dock-handoff-note").hidden = !lateHandoff;
    get("dock-manifest-rows").replaceChildren();
    populateTable("dock-manifest-rows", cartons.map(carton => [
      carton.id, carton.branch, carton.manifest, lateHandoff && carton.reliefHandoff ? "Unsigned" : "Signed",
    ]));
  }
  if (firstChapter === 0) get("restart").textContent = "Restart orientation";
  else if (firstChapter === index) get("restart").textContent = "Restart " + department;
  get("completion").hidden = true;
  get("terminal-view").inert = false;
  get("enter").disabled = false;
  get("skip-entrance").hidden = true;
  loadChapter(progress);
  if (progress) {
    restoreChapterView(progress);
    return;
  }
  showView("entrance", "enter");
}

function restoreChapterView(progress) {
  if (room.outcome) {
    showView("terminal", "terminal-heading");
    showCompletion(run.price - progress.decisionChange);
    return;
  }
  if (chapter === serviceDesk && progress.detour && detour.restore(progress.detour, progress.view)) return;
  switch (progress.view) {
    case "orientation": showOrientation(); break;
    case "entrance": showView("entrance", "enter"); break;
    case "records": showView("records", "leave-records"); break;
    case "terminal":
      currentView = progress.terminalReturnView === "records" ? "records" : "office";
      openTerminal();
      break;
    default: showView("office", "office-view");
  }
}

function saveCheckpoint({ slot } = {}) {
  const manual = slot !== undefined;
  if (!campaignRun || (!autosaveReady && !manual)) return;
  const lateCampaign = inCampaign();
  const chapterProgress = lateCampaign ? null : {
    index: chapterIndex, view: currentView, openingPrice, decisionChange, puzzleSolved, routingChange, terminalReturnView,
    followupAsked, decisionChoice: decisionForm.querySelector("input:checked")?.value,
    routingChoice: chapter === serviceDesk ? routingForm.querySelector("input:checked")?.value : undefined,
    reviewed: [...room.reviewed], notices: room.notices, outcome: room.outcome, routing: room.routing,
    detour: chapter === serviceDesk ? detour.snapshot() : null,
  };
  const snapshot = {
    run: packRun(run),
    records: campaignRecords,
    story: campaignState,
    completedChapter: lateCampaign ? chapters.length - 1 : chapterIndex - (room.outcome ? 0 : 1),
    chapterProgress,
    notes: postItText.value,
  };
  if (manual) {
    const view = visibleView();
    const location = view === "orientation" ? "New employee orientation" :
      view.startsWith("it-") ? "IT" : get("department-name").textContent;
    const roomImage = get(lateCampaign ? "campaign-image" : view.startsWith("it-") ? "it-office-image" : "office-image");
    snapshot.slotDetails = {
      location, savedAt: new Date().toISOString(), staticMode,
      thumbnail: captureSaveThumbnail(workspace.querySelector(".tape-picture"), location, roomImage),
    };
  }
  const written = writeSave(snapshot, { playtest, slot });
  if (manual) {
    if (written) {
      refreshLoadGame();
      showSaveNotice("Saved to slot " + slot);
    }
  } else {
    if (!written && !autosaveFailed) showSaveNotice("Autosave unavailable", true);
    autosaveFailed = !written;
  }
  return written;
}

function showSaveNotice(message, error) {
  clearTimeout(saveNoticeTimeout);
  saveStatus.toggleAttribute("data-error", error);
  saveStatus.textContent = message;
  saveNoticeTimeout = setTimeout(() => { saveStatus.textContent = ""; }, error ? 4500 : 2400);
}

function launchCampaign() {
  get("completion").hidden = true;
  showView("campaign", "campaign-panel");
  const start = createCampaign({
    run, records: campaignRecords, state: campaignState, save: saveCheckpoint, staticMode,
    playDialogue: playCampaignDialogue, showEarningsReport,
    setRoomHint(text) {
      caseStatus.textContent = text;
      caseStatus.hidden = !text || text === get("assignment").textContent;
      campaignNotes.hidden = !text;
    },
  });
  start((department, title, assignment) => {
    document.title = department + " · Maximizing Shareholder Value";
    get("department-name").textContent = department;
    get("department-case").textContent = title;
    get("assignment").textContent = assignment;
    caseStatus.hidden = true;
    updatePostIt();
  });
  saveCheckpoint();
}

function seedCampaignTest() {
  const lastCase = campaignTestRoom ?? (hrTest ? "training" : chapters.at(-1).caseId);
  const testCases = cases.slice(0, cases.findIndex(file => file.id === lastCase) + 1);
  for (const [index, file] of testCases.entries()) {
    if (index) advance(run);
    const openingPrice = run.price;
    const sample = index ? createRoom(run) : room;
    if (file.id === campaignTestRoom && !boardroomTest) {
      Object.assign(campaignState, {
        stage: file.id, screen: "entrance", destination: "department",
        room: { notices: sample.notices, openingPrice },
        work: { reviewed: [], solved: false, report: null },
      });
      break;
    }
    for (const source of sample.file.sources.keys()) readSource(sample, source, { chargeReview: false });
    if (sample.file.workflow === "triage") resolveTriage(sample, 0);
    const before = run.price;
    sign(sample, 1);
    campaignRecords.push(signedCase(sample, index === 0 || index === 1));
    if (index === chapters.length - 1) campaignState = beginInvestigation(campaignRecords);
    const checkpoint = nextInvestigation[file.id];
    if (checkpoint) recordDeparture(campaignState, campaignRecords, checkpoint);
    if (hrTest && file.id === lastCase) {
      Object.assign(campaignState, { stage: checkpoint, screen: "entrance", destination: "hr" });
    }
    if (boardroomTest && sample.final) {
      Object.assign(campaignState, {
        stage: file.id, screen: "entrance", destination: "vote",
        room: { notices: sample.notices, openingPrice },
        work: { reviewed: [...sample.reviewed], solved: true, report: {
          option: sample.outcome, closing: run.price, change: run.price - before,
        } },
      });
    }
  }
  launchCampaign();
}

get("renewal-copy").textContent = "Full renewal is due this quarter. Partial renewal covers six high-volume machines at a higher rate per unit. Identify the covered units by asset tag when filing the renewal.";
get("log-copy").textContent = cases[0].sources[2].text;
populateTable("vendor-schedule", vendorSchedule);
populateTable("call-log", callLog);
populateTable("fax-models", offeredModels);
populateTable("inventory-lots", agingReport);
Array.from(get("relief-call-counts").rows).forEach((row, index) => {
  const [, calls, dispatch] = schedule.rows[index];
  row.cells[1].textContent = calls;
  row.cells[2].textContent = dispatch;
});
get("relief-shipping-note").textContent =
  `Shipping starts matching orders to the log at ${schedule.start} p.m. The dispatch pickup is at ${schedule.start + 2} p.m. Leave both hours for reconciliation and handoff.`;
for (const carton of cartons) {
  const item = document.createElement("li");
  const tag = document.createElement("strong");
  tag.textContent = "Carton " + carton.id;
  const label = document.createElement("span");
  label.textContent = carton.label || "Serial missing";
  item.append(tag, label);
  if (carton.note) {
    const note = document.createElement("small");
    note.textContent = carton.note;
    item.append(note);
  }
  get("dock-label-list").append(item);
}
for (const [index, option] of triage.options.entries()) {
  const label = document.createElement("label");
  label.className = "decision-option";
  label.className = "decision-option";
  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "routing";
  radio.value = index;
  const title = document.createElement("span");
  title.textContent = option.name;
  label.append(radio, title);
  get("routing-options").append(label);
}
function updateOrientationCaptions() {
  const text = Array.from(orientationTrack.activeCues ?? [], cue => cue.text).join("\n");
  orientationCaption.firstElementChild.textContent = text;
  orientationCaption.hidden = !text;
}

orientationTrack.addEventListener("cuechange", updateOrientationCaptions);
bindCaptions(orientationCaptions, () => [orientationTrack], updateOrientationCaptions);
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
workspace.addEventListener("click", dockAmbience.update);
for (const event of ["ended", "play", "seeking", "volumechange"]) {
  opening.addEventListener(event, dockAmbience.update);
}
followup.addEventListener("play", dockAmbience.update);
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
const playtestQuery = playtest ? "&playtest=1" : "";
const slotPicker = createSaveSlotPicker();
function refreshLoadGame() {
  loadGame.disabled = !hasManualSaves(playtest);
  loadGame.hidden = !campaignRun && loadGame.disabled;
}
saveGame.hidden = !campaignRun;
refreshLoadGame();
window.addEventListener("storage", refreshLoadGame);
saveGame.addEventListener("click", () => {
  setMenuOpen(false);
  slotPicker.open({ mode: "save", playtest, returnFocus: menuToggle, onSelect: slot => saveCheckpoint({ slot }) });
});
loadGame.addEventListener("click", () => {
  setMenuOpen(false);
  slotPicker.open({
    mode: "load", playtest, returnFocus: menuToggle,
    onSelect(slot, save) {
      if (!save) return false;
      location.search = slotResumeQuery(slot, playtest, save);
    },
  });
});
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
recordsImage.addEventListener("error", () => {
  const image = new URL(recordsImage.src);
  if (image.searchParams.has("retry")) return;
  image.searchParams.set("retry", "1");
  recordsImage.src = image.href;
});
reducedMotion.addEventListener("change", updateOfficeIdle);
get("enter").addEventListener("click", () => {
  get("enter").disabled = true;
  get("skip-entrance").hidden = false;
  get("skip-entrance").focus();
  if (staticMode) {
    skipStillEntrance = walkToDoor(get("entrance-still"), () => {
      skipStillEntrance = undefined;
      enterOffice();
    });
  } else entrance.play().catch(enterOffice);
});
get("skip-entrance").addEventListener("click", () => (skipStillEntrance ?? enterOffice)());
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
get("leave-conversation").addEventListener("click", () => leaveConversation());
opening.addEventListener("ended", () => {
  if (visibleView() === "conversation" && !opening.hidden && campaignConversation?.onEnded) {
    leaveConversation(true);
  }
});
followup.addEventListener("ended", () => {
  if (visibleView() === "conversation" && !followup.hidden) leaveConversation();
});
get("conversation-view").addEventListener("consulted", () => {
  if (campaignConversation) campaignConversation.onConsulted?.();
  else review(0);
});
get("conversation-view").addEventListener("followup-asked", () => {
  if (campaignConversation) {
    campaignConversation.onFollowup();
    return;
  }
  updateCaseStatus();
  saveCheckpoint();
});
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
    if (button === campaignNotes) setMenuOpen(false);
    postItOpen = button.dataset.postIt === "open" || !postItOpen;
    updatePostIt();
    if (postItOpen) postItText.focus({ preventScroll: true });
  });
}
for (const dialog of paperDialogs) dialog.addEventListener("close", updatePostIt);
for (const station of ["shift-board", "release-checklist"]) {
  get("open-" + station).addEventListener("click", () => openStation(station));
  get("leave-" + station).addEventListener("click", () => closeStation(station));
}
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
  if (puzzleSolved) return;
  if (!room.reviewed.has(1) || !room.reviewed.has(2)) {
    coverageFeedback.textContent = chapter.picker.bothRecords;
    return;
  }
  const tags = new Set(new FormData(coverageForm).getAll("asset"));
  if (tags.size !== chapter.picker.count) {
    coverageFeedback.textContent = chapter.picker.wrongCount;
    return;
  }
  if (!chapter.picker.matches(tags, pickerRecords[chapter.key])) {
    coverageFeedback.textContent = chapter.picker.mismatch;
    return;
  }
  puzzleSolved = true;
  closeCoveragePicker();
  saveCheckpoint();
});
decisionForm.addEventListener("change", event => {
  updateDecision();
  if (event.target.id === "targeted-decision" && !puzzleSolved) {
    if (chapter.schedule) openStation("shift-board");
    else if (chapter.release) openStation("release-checklist");
    else openCoveragePicker();
  } else updateCaseStatus();
  saveCheckpoint();
});
routingForm.addEventListener("change", () => {
  if (!routingRequirements().length && routingForm.querySelector("input:checked:not(:disabled)") && detour.interrupt()) return;
  updateRouting();
  saveCheckpoint();
});
routingForm.addEventListener("submit", event => {
  event.preventDefault();
  const selected = routingForm.querySelector("input:checked:not(:disabled)");
  if (!selected || routingRequirements().length || detour.interrupt() || !detour.restored) return;
  if (!resolveTriage(room, Number(selected.value))) return;
  routingChange = run.event.cents;
  updateDecision();
  updateCaseStatus();
  get("terminal-heading").focus({ preventScroll: true });
  saveCheckpoint();
});
decisionForm.addEventListener("submit", event => {
  event.preventDefault();
  const choice = decisionForm.querySelector("input:checked:not(:disabled)");
  if (!choice) return;
  const index = Number(choice.value);
  const previousPrice = run.price;
  if (optionRestriction(room.file.options[index]) || !sign(room, index)) return;
  if (campaignRun) {
    const advanced = puzzleSolved || (chapter === serviceDesk &&
      room.outcome.flag === "desk-budget" && dispatchRecordsRead());
    campaignRecords.push(signedCase(room, advanced));
    if (chapter === operations) campaignState = beginInvestigation(campaignRecords);
  }
  showCompletion(previousPrice);
});
get("restart").addEventListener("click", () => {
  if (campaignRun) location.search = "orientation=1" + playtestQuery + (staticMode ? "&presentation=static" : "");
  else location.reload();
});
postItText.addEventListener("input", () => saveCheckpoint());

if (resumed) {
  postItText.value = resumed.notes ?? "";
  if (resumed.chapterProgress) startChapter(resumed.chapterProgress.index, resumed.chapterProgress);
  else if (campaignState) launchCampaign();
  else startChapter(resumed.completedChapter + 1);
} else if (campaignTest) {
  seedCampaignTest();
} else if (creditsTest) {
  campaignState = { screen: "credits" };
  launchCampaign();
} else if (firstChapter) {
  startChapter(firstChapter);
  if (startsInIt) {
    // The regular detour begins after Sandra and both Service Desk records are reviewed.
    for (const index of room.file.sources.keys()) review(index);
    get("restart").textContent = "Restart IT";
    detour.enterIt();
  }
} else {
  loadChapter();
  if (campaignRun) showOrientation();
}
autosaveReady = true;
