import { createRoom, missingEvidence, money, newRun, pricedOption, readSource, sign, signedMoney, terminalRequirements } from "../game.mjs?v=2";
import { assets, callLog, coverageCount, matchesCoverage } from "./maintenance.mjs?v=2";
import { followupAsked, pauseConversation, playConversation } from "./scene.mjs?v=6";

const get = id => document.getElementById(id);
const room = createRoom(newRun());
const { file, run } = room;
const entrance = get("entrance");
const followup = get("followup");
const officeIdle = get("office-idle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const workspace = get("scene-workspace");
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
  entrance: [get("entrance-view"), get("entrance-actions")],
  office: [get("office-view")],
  records: [get("records-view"), get("records-actions")],
  conversation: [get("conversation-view"), get("conversation-actions")],
  terminal: [get("terminal-view"), get("terminal-actions")],
};
const paperRecords = {
  renewal: { dialog: get("renewal-dialog"), index: 1 },
  log: { dialog: get("log-dialog"), index: 2 },
};
const paperDialogs = Object.values(paperRecords).map(record => record.dialog);
let currentView = "entrance";
let terminalReturnView = "office";
let coverageSolved = false;
let postItOpen = false;

function nextStep() {
  const consulted = room.reviewed.has(0);
  const readRecord = room.reviewed.has(1) || room.reviewed.has(2);
  if (currentView === "entrance") return "Enter Facilities to investigate the renewal and sign a maintenance decision.";
  if (currentView === "conversation") {
    if (followupAsked && consulted) {
      return followup.hidden ? "Return to the office when you’re ready." : "You’ll return to the office when Marlene’s reply ends.";
    }
    return consulted
      ? "Ask a follow-up or return to the office."
      : "Listen to Marlene or read the transcript.";
  }
  if (currentView === "terminal") {
    if (!coveragePicker.hidden) return "Select the six busiest machines by asset tag.";
    if (coverageSolved && get("targeted-decision").checked) return "Coverage verified. Sign the decision when you’re ready.";
    return consulted && readRecord
      ? "Choose a renewal option and sign your decision."
      : "Check the terminal for what you need before signing.";
  }
  if (currentView === "records") {
    if (!readRecord) return "Open either record to meet the paperwork requirement.";
    if (!consulted) return "Paperwork reviewed. Talk to Marlene before filing a decision.";
    if (!coverageSolved) return "You can sign now. To cover just six, note the overnight asset tags from both papers.";
  } else {
    if (!consulted) return "Click Marlene to hear what Facilities needs.";
    if (!readRecord) return "Inspect the records on Marlene’s desk. You need to read at least one before signing.";
    if (!coverageSolved) return "Sign at the decision terminal, or use both records to unlock coverage for just the six busiest machines.";
  }
  return "Targeted coverage is available. Open the decision terminal to choose and sign.";
}

function updateCaseStatus() {
  caseStatus.textContent = nextStep();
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

function showView(view, focusId) {
  currentView = view;
  for (const [name, elements] of Object.entries(views)) {
    for (const element of elements) element.hidden = name !== view;
  }
  updateCaseStatus();
  updateOfficeIdle();
  updatePostIt();
  get(focusId).focus({ preventScroll: true });
}

function enterOffice() {
  if (currentView !== "entrance") return;
  entrance.pause();
  showView("office", "talk");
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
    ? "" : "Read both the renewal and the call log before applying coverage.";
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

function openDocument(name) {
  const record = paperRecords[name];
  review(record.index);
  showPaper(record.dialog);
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
  for (const [tag] of assets) {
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
  get("coverage-count").textContent = marked + " of " + coverageCount + " marked";
}

function populateDecision() {
  const panel = get("decision-options");
  for (const [index, option] of file.options.entries()) {
    const label = document.createElement("label");
    label.className = "decision-option";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "decision";
    radio.value = index;
    if (option.flag === "maintenance-targeted") radio.id = "targeted-decision";
    const title = document.createElement("span");
    title.textContent = option.name;
    const delta = document.createElement("strong");
    delta.textContent = signedMoney(pricedOption(run, option).cents);
    const reason = document.createElement("small");
    reason.id = "decision-reason-" + index;
    radio.setAttribute("aria-describedby", reason.id);
    label.append(radio, title, delta, reason);
    panel.append(label);
  }
}

function optionRestriction(option) {
  const missing = missingEvidence(room, option);
  if (missing.length) return "Required: " + missing.join(", ");
  if (option.flag === "maintenance-targeted" && !coverageSolved) return "Select and verify six asset tags.";
  return "";
}

function updateDecision() {
  const requirements = terminalRequirements(room);
  get("decision-requirements").textContent = requirements.length
    ? requirements.join(" ")
    : "Amounts show the quote change on signing.";
  for (const radio of decisionForm.querySelectorAll("input")) {
    const option = file.options[Number(radio.value)];
    const targeted = option.flag === "maintenance-targeted";
    const restriction = optionRestriction(option);
    radio.disabled = requirements.length > 0 || (!targeted && Boolean(restriction));
    get(radio.getAttribute("aria-describedby")).textContent = targeted && coverageSolved ? "Six asset tags verified." : restriction;
  }
  const selected = decisionForm.querySelector("input:checked:not(:disabled)");
  signButton.disabled = !selected || Boolean(optionRestriction(file.options[Number(selected.value)]));
}

function showCompletion() {
  updateOfficeIdle();
  get("apex-price").textContent = money(run.price);
  workspace.hidden = true;
  get("terminal-actions").hidden = true;
  get("case-objective").hidden = true;
  get("assignment").hidden = true;
  get("completion-decision").textContent = room.outcome.name;
  get("completion-result").textContent = room.outcome.result;
  get("completion-price").textContent = signedMoney(room.outcome.cents) + " from the decision · New Apex quote " + money(run.price);
  get("completion").hidden = false;
  get("completion-heading").focus();
}

get("assignment").textContent = "Apex’s maintenance contract is due for renewal. Decide which machines the company should keep covered.";
get("renewal-copy").textContent = "Full renewal is due this quarter. Partial renewal covers six high-volume machines at a higher rate per unit. Identify the covered units by asset tag when filing the renewal.";
get("log-copy").textContent = file.sources[2].text;
populateTable("vendor-schedule", assets);
populateTable("call-log", callLog);
populateCoverage();
updateCoverageCount();
populateDecision();
updateCaseStatus();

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
for (const button of document.querySelectorAll("[data-document]")) {
  button.addEventListener("click", () => openDocument(button.dataset.document));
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
    coverageFeedback.textContent = "Read the renewal and the call log before submitting.";
    return;
  }
  const tags = new Set(new FormData(coverageForm).getAll("asset"));
  if (tags.size !== coverageCount) {
    coverageFeedback.textContent = "Mark exactly six machines.";
    return;
  }
  if (!matchesCoverage(tags)) {
    coverageFeedback.textContent = "These tags don’t match the overnight entries. Compare the branch and machine names in both records.";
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
  if (!optionRestriction(file.options[index]) && sign(room, index)) showCompletion();
});
get("restart").addEventListener("click", () => location.reload());
