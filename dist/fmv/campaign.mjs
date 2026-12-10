import { advance, closeQuarter, createRoom, missingEvidence, modules, money, sign, signedMoney } from "../game.mjs?v=6";
import { createIdleLoop } from "./idle-loop.mjs";
import { walkToDoor } from "./entrance-motion.mjs?v=3";
import { campaignRooms, contacts, recordDeparture, signedCase } from "./campaign-state.mjs?v=6";
import { creditsUpdates, departmentClips, departureEvidence, deskBriefs, hrReplies, images, namesFor, nextAssignment, nextInvestigation, vacantRecords } from "./campaign-content.mjs?v=24";
import { practiceOrder, shuffleClues } from "./puzzle-clues.mjs";

const files = Object.fromEntries(modules.flatMap(module => module.cases).map(file => [file.id, file]));
const investigationOrigins = Object.fromEntries(Object.entries(nextInvestigation).map(([room, stage]) => [stage, room]));
const get = id => document.getElementById(id);
const asset = name => "media/campaign/" + name + ".jpg";
const rolloutOrientationLines = [
  "Welcome to Apex Business Systems, the world’s first AI-powered corporation.",
  "For your first assignment, walk me through a task only you know how to do.",
];

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, action) {
  const node = element("button", text);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

export function createCampaign({ run, records, state, save, staticMode = false, playDialogue, showEarningsReport, setRoomHint }) {
  const image = get("campaign-image");
  const idle = get("campaign-idle");
  const idleLoop = createIdleLoop(idle);
  const scene = get("campaign-view");
  const panel = get("campaign-panel");
  const terminal = get("campaign-terminal");
  const terminalHeading = get("campaign-terminal-heading");
  const terminalActions = get("campaign-terminal-actions");
  const reader = get("campaign-reader");
  const credits = get("campaign-credits");
  const heading = get("campaign-reader-heading");
  const body = get("campaign-reader-body");
  const status = get("campaign-status");
  const actions = get("campaign-buttons");
  const practice = practiceOrder(run.puzzleSeed);
  const entranceActions = get("campaign-entrance-actions");
  const vacantActions = get("campaign-vacant-actions");
  const hotspotLayer = get("campaign-hotspots");
  const disconnectTone = staticMode ? null : new Audio();
  if (disconnectTone) {
    disconnectTone.preload = "none";
    disconnectTone.src = "media/campaign/disconnected.wav";
    disconnectTone.volume = 0.5;
  }
  const opened = () => state.departures.find(item => item.checkpoint === state.stage);
  let room;
  let lastFocus;
  let restoreReaderShot;
  let stopCredits;
  let meta;
  let currentReport;

  function setStatus(text) {
    status.textContent = text;
    setRoomHint(scene.hasAttribute("data-explore") ? text : "");
  }

  function focusRoom() {
    if (scene.inert) return;
    const target = !credits.hidden ? (credits.querySelector(".credits-home") ?? credits) :
      !entranceActions.hidden ? entranceActions.firstElementChild :
      !terminal.hidden ? terminalHeading : scene.hasAttribute("data-explore") ? scene : panel;
    target.focus({ preventScroll: true });
  }

  function closeReader(restoreFocus = true) {
    disconnectTone?.pause();
    reader.hidden = true;
    vacantActions.hidden = !vacantActions.childElementCount;
    hotspotLayer.inert = false;
    restoreReaderShot?.();
    restoreReaderShot = null;
    if (restoreFocus) {
      if (lastFocus?.isConnected && !reader.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
      else focusRoom();
    }
  }

  function openReader(title, content, kind = "paper", sourceFocus = document.activeElement) {
    closeReader(false);
    lastFocus = sourceFocus;
    heading.textContent = title;
    body.replaceChildren(...content);
    reader.dataset.kind = kind;
    reader.hidden = false;
    vacantActions.hidden = true;
    hotspotLayer.inert = true;
    body.scrollTop = 0;
    heading.focus();
  }

  function paragraphs(lines) {
    return lines.map(line => element("p", line));
  }

  function papers(title, lines) {
    openReader(title, paragraphs(lines));
  }

  get("campaign-close").addEventListener("click", () => closeReader());
  get("leave-campaign-terminal").addEventListener("click", () => transition("department"));
  reader.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeReader();
    }
  });

  function showStill(source, alt) {
    image.onerror = () => {
      image.onerror = null;
      image.src = "media/orientation.jpg";
    };
    image.src = source;
    image.alt = alt;
  }

  function showPhoto(name, alt, animate = false) {
    showStill(asset(name), alt);
    const wanted = animate && !staticMode ? "media/campaign/" + name + "-idle.mp4" : "";
    if (wanted && idle.getAttribute("src") !== wanted) idle.src = wanted;
    idleLoop.setWaiting(Boolean(wanted));
  }

  function controls(list) {
    actions.replaceChildren(...list.map(([label, action]) => button(label, action)));
  }

  function hotspots(list) {
    hotspotLayer.replaceChildren(...list.map(([label, action, coords]) => {
      const control = button("", action);
      control.className = "hotspot";
      control.append(element("span", label));
      ["left", "top", "width", "height"].forEach((key, i) => control.style.setProperty("--" + key, coords[i] + "%"));
      return control;
    }));
  }

  function transition(screen) {
    state.screen = screen;
    save();
    render();
    if (reader.hidden) focusRoom();
  }

  function travel(destination) {
    state.destination = destination;
    transition("entrance");
  }

  function mark(key, value = true) {
    state.marks[key] = value;
    save();
  }

  function showTerminal(task, content, form = element("div"), submit) {
    const config = departmentClips[state.stage];
    terminal.classList.toggle("mainframe", Boolean(config.mainframe));
    terminalHeading.textContent = config.terminal;
    const titlebar = terminalHeading.parentElement;
    const workArea = element("div", null, "terminal-content");
    workArea.tabIndex = 0;
    workArea.append(element("h3", task), ...content);
    form.className = "terminal-form";
    form.replaceChildren(workArea);
    if (submit) {
      const footer = element("div", null, "terminal-buttons");
      footer.append(submit);
      form.append(footer);
    }
    titlebar.parentElement.replaceChildren(titlebar, form);
    terminal.hidden = false;
    terminalActions.hidden = false;
    terminalHeading.focus({ preventScroll: true });
  }

  function fields(title, intro, questions, resolve) {
    const form = element("form", "", "campaign-form");
    const terminalSession = state.screen === "terminal";
    for (const [label, choices] of questions) {
      const row = element("label", label);
      const select = element("select");
      if (terminalSession) select.className = "mainframe-select";
      const blank = element("option", "Choose…");
      blank.value = "";
      select.append(blank);
      for (const [value, description] of shuffleClues(choices, run.puzzleSeed, title + "/" + label)) {
        const item = element("option", description);
        item.value = value;
        select.append(item);
      }
      select.required = true;
      row.append(select);
      form.append(row);
    }
    const feedback = element("p", "", "campaign-feedback");
    feedback.setAttribute("role", "status");
    const submit = element("button", "Verify");
    submit.type = "submit";
    form.addEventListener("submit", event => {
      event.preventDefault();
      const values = [...form.querySelectorAll("select")].map(select => select.value);
      feedback.textContent = resolve(values) ?? "";
    });
    if (terminalSession) {
      const rows = element("div", null, "campaign-form");
      rows.append(...form.children, feedback);
      showTerminal(title, [...paragraphs(intro), rows], form, submit);
    } else {
      form.append(submit, feedback);
      openReader(title, [...paragraphs(intro), form]);
    }
  }

  function firstPhone(departure) {
    const person = contacts[departure.id];
    if (!state.marks.called) mark("called");
    papers("Extension " + person.extension, [
      "You dial " + person.name + "’s extension from the signed decision.",
      "Three tones. The number you have dialed is no longer in service.",
    ]);
    if (disconnectTone && !get("opening").muted) {
      disconnectTone.currentTime = 0;
      disconnectTone.play().catch(() => {});
    }
    renderDeskControls();
  }

  function firstFax(departure) {
    mark("firstFax");
    papers("Fax from Human Resources", [
      "To: Executive Office",
      "The position held by " + contacts[departure.id].name + " has been eliminated in the ordinary course of business. Your paperwork can be filed without that signature.",
      "Please direct further inquiries to Human Resources. Do not request countersignatures from former staff.",
    ]);
  }

  function renderDeskControls() {
    const departure = opened();
    const person = contacts[departure.id];
    if (state.stage === "first") {
      hotspots([
        ["Call " + person.name, () => firstPhone(departure), [13, 67, 18, 20]],
        ["File the paperwork", fileEvidence, [37, 74, 28, 21]],
        ...(state.marks.called ? [["Visit " + person.department, () => travel("vacant"), [11, 10, 25, 54]]] : []),
        ...(state.marks["read-" + departure.reference] ? [["Read HR fax", () => firstFax(departure), [72, 55, 26, 27]]] : []),
      ]);
      setStatus(state.marks["read-" + departure.reference]
        ? "The return copy is on your desk. Read HR’s reply and file the evidence."
        : state.marks.called ? "Check the office in person." : deskBriefs.first);
    } else {
      hotspots([["Transfer packet", () => showLeadPacket("desk"), [37, 74, 28, 21]]]);
      setStatus(deskBriefs[state.stage]);
    }
  }

  function investigationActions(location) {
    if (state.stage === "first") return [["Back to your office", () => travel("desk")]];
    const person = contacts[opened().id];
    return [
      ...(location === "vacant" ? [] : [["Visit " + person.department, () => travel("vacant")]]),
      ...(location === "hr" ? [] : [["Go to HR Records", () => travel("hr")]]),
      ["Compare records", fileEvidence],
    ];
  }

  function showLeadPacket(location, title = "Transfer packet", lines = [deskBriefs[state.stage]], extra = []) {
    const next = element("div", null, "campaign-reader-actions");
    for (const [label, runAction] of [...extra, ...investigationActions(location)]) {
      next.append(button(label, runAction));
    }
    openReader(title, [...paragraphs(lines), next]);
  }

  function showInvestigation() {
    const id = investigationOrigins[state.stage];
    const department = campaignRooms[id].department;
    meta(department, "Staffing investigation", deskBriefs[state.stage]);
    showPhoto(departmentClips[id].key, department + " after the earnings report");
    hotspots([["Transfer packet", () => showLeadPacket("department"), departmentClips[id].hotspots.first]]);
    setStatus(deskBriefs[state.stage]);
  }

  function fileEvidence() {
    const departure = opened();
    const person = contacts[departure.id];
    const initial = state.stage === "first";
    if (!state.marks["read-" + departure.reference] || !state.marks[initial ? "firstFax" : "verified-" + state.stage]) {
      papers(initial ? "Executive filing copy" : "Transfer packet", [
        "Countersignature column — " + person.name + ", " + person.department + ".",
        "Department approval — " + departure.decision + ".",
        initial ? "Call the extension, inspect the transfer at the desk, then collect HR’s reply."
          : "Gather the transfer from the office and verify the corresponding entry in the staffing file.",
      ]);
      return;
    }
    const possibleNames = records.map(record => [record.id, contacts[record.id].name]);
    if (!initial) {
      fileFollowup(departure, possibleNames);
      return;
    }
    fields(initial ? "File the missing signature" : "File the evidence", [
      "Approval on file — " + departure.decision + ".",
      "Match the name and the staffing entry to the departmental transfer. Your signed record stays on file.",
    ], [
      ["Whose signature is missing?", possibleNames],
      ["What duty moved to Program Services?", [
        ["vendor", "Review the outside vendor’s insurance"],
        ["learned", departure.learned.charAt(0).toUpperCase() + departure.learned.slice(1)],
        ["archive", "Move inactive records to offsite storage"],
      ]],
      ["Which cost is forecast to fall?", [
        ["labor", "Weekly labor cost of the transferred duty"],
        ["tax", "Local property tax"],
        ["freight", "Postage and freight on all customer orders"],
      ]],
    ], values => {
      if (values.join("/") !== [departure.id, "learned", "labor"].join("/")) {
        return "Compare the name, transferred duty and labor line on the two records.";
      }
      startCase(nextAssignment[state.stage]);
    });
  }

  function fileFollowup(departure, possibleNames) {
    const choice = (value, label = value) => [value, label];
    const previous = state.departures.at(-2);
    const names = ["Most recent departure", possibleNames];
    const trigger = ["Shared authorization", [choice("14-A"), choice("91-C"), choice("72-B")]];
    const questions = { second: [
      ["Earlier transfer", [choice(departure.reference), choice(previous.reference), choice("TR-19")]],
      names,
      trigger,
    ], audit: [
      names,
      ["Where was the work reassigned?", [
        choice("program", "Program Services"),
        choice("client", "The client’s purchasing office"),
        choice("hr", "Human Resources"),
      ]],
      ["Which agreement is still on file?", files.client.options.map(option => choice(option.name))],
    ], final: [
      names,
      ["What can the board still stop?", [
        choice("prior", "The departures that have already taken effect"),
        choice("rollout", "The proposed expansion and its next transfers"),
      ]],
      ["Which release reaches the board?", files.numbers.options.map(option => choice(option.name))],
    ] }[state.stage];
    const report = { second: [previous.reference, departure.id, departure.authorization],
      audit: [departure.id, "program", records.find(item => item.id === "client")?.decision],
      final: [departure.id, "rollout", records.find(item => item.id === "numbers")?.decision],
    }[state.stage];
    const prompt = { second: "Put the two transfers in order and identify who authorized them.",
      audit: "Compare the renewed account, the new contact, and the transfer you found.",
      final: "Summarize what has already happened and what the board can still stop.",
    }[state.stage];
    fields("File the evidence", [prompt], questions, values => {
      if (values.some((value, index) => value !== report[index])) {
        return "Check the staffing file, department copy and signed decision against your answers.";
      }
      startCase(nextAssignment[state.stage]);
    });
  }

  function showVacant(departure) {
    const person = contacts[departure.id];
    const initial = state.stage === "first";
    const evidence = "read-" + departure.reference;
    function updateVacantScene() {
      const hasRead = state.marks[evidence];
      const next = hasRead ? investigationActions("vacant") : [];
      vacantActions.replaceChildren(...next.map(([label, action]) => button(label, action)));
      vacantActions.hidden = !hasRead || !reader.hidden;
      if (!hasRead) {
        setStatus(person.name + "’s chair is empty. The department copy is still on the desk.");
      } else if (initial) {
        setStatus("Take the department copy back to your office.");
      } else {
        setStatus(state.marks["verified-" + state.stage] ? "Both records are ready to compare here." :
          "Take the department copy to HR Records and check the routing book.");
      }
    }
    const read = () => {
      mark(evidence);
      papers(person.records, departureEvidence(departure));
      updateVacantScene();
    };
    showPhoto(images[departure.id] + "-vacant", "Vacant desk in " + person.department);
    const spots = vacantRecords[departure.id];
    hotspots([
      [person.records, read, spots.record],
      ["Transfer packet", () => papers("Transfer packet", [deskBriefs[state.stage]]), spots.packet],
    ]);
    updateVacantScene();
  }

  function showHR(departure) {
    const person = contacts[departure.id];
    const prior = state.departures.at(-2);
    const verified = "verified-" + state.stage;
    function updateHRStatus() {
      if (!state.marks[verified]) setStatus("Match the extension change to the routing book.");
      else setStatus(state.marks["read-" + departure.reference] ? "Both records are ready to compare here." :
        "Routing verified. Visit " + person.department + " for the department copy.");
    }
    const readHR = () => {
      mark("hr-" + state.stage);
      showLeadPacket("hr", "Staffing file", [
        "Routing entry " + departure.reference + " — " + person.name + ", extension " + person.extension + ".",
        "Payroll register — " + namesFor(state.departures).join(", ") + ".",
        "Prior routing entry " + prior.reference + " and current entry " + departure.reference + " share approval " + departure.authorization + ".",
        "Human Resources reply — " + hrReplies[state.stage],
        ...(state.stage === "audit" ? ["Account handover — Correspondence for transferred roles now goes to Program Services at Apex Business Systems. The current account terms stay on file."] : []),
        ...(state.stage === "final" ? ["Board packet — Further transfers await the approval vote. This file lists the roles whose departures have already taken effect."] : []),
      ]);
    };
    const verify = () => {
      if (!state.marks["hr-" + state.stage]) {
        const message = "Open the staffing file before updating the routing book.";
        setStatus(message);
        papers("Routing book", [message]);
        return;
      }
      fields("Verify the routing book", [
        "The retirement file uses code 14-A. A temporary assignment uses code 72-B.",
        "Use the exit notes to identify the current transfer and its shared approval code.",
      ], [
        ["Most recent entry", [[prior.reference, prior.reference], [departure.reference, departure.reference], ["archive", "Archived entry TR-19"]]],
        ["Shared approval", [["14-A", "14-A"], ["91-C", "91-C"], ["72-B", "72-B"]]],
      ], values => {
        if (values[0] !== departure.reference || values[1] !== departure.authorization) return "Check the current entry and the authorization on both transfers.";
        mark(verified);
        updateHRStatus();
        showLeadPacket("hr", "Routing verified", ["The department copy and the HR routing entry share authorization " + departure.authorization + "."]);
      });
    };
    showPhoto("hr-records", "Records counter and filing cabinets");
    const reportId = { audit: "client", final: "numbers" }[state.stage];
    const report = records.find(item => item.id === reportId);
    const reportAction = report ? [["Read signed decision", () => papers("Signed decision", [report.decision])]] : [];
    hotspots([
      ["Read staffing file", readHR, [3, 54, 25, 15]],
      ["Verify routing book", verify, [40, 58, 34, 17]],
      ["Transfer packet", () => showLeadPacket("hr", undefined, undefined, reportAction), [78, 46, 21, 25]],
    ]);
    updateHRStatus();
  }

  function startCase(id) {
    advance(run);
    const openingPrice = run.price;
    room = createRoom(run);
    if (room.file.id !== id) throw new Error("Unexpected department in the FMV campaign");
    state.stage = id;
    state.work = { reviewed: [], solved: false, report: null };
    state.room = { notices: room.notices, openingPrice };
    travel("department");
  }

  function consult() {
    const { id, sources } = room.file;
    const person = campaignRooms[id];
    const dialogue = departmentClips[id];
    if (!staticMode && dialogue.introductionMedia) {
      closeReader(false);
      idleLoop.setWaiting(false);
      playDialogue({
        still: "media/campaign/" + dialogue.conversationStill,
        idle: dialogue.conversationIdle ? "media/campaign/" + dialogue.conversationIdle : undefined,
        alt: person.name + " speaking in " + person.department,
        introductionMedia: dialogue.introductionMedia,
        replyMedia: dialogue.replyMedia,
        opening: dialogue.greeting,
        question: dialogue.question,
        reply: dialogue.followup,
      }, {
        alreadyAsked: state.work.followupAsked,
        onConsulted: () => readCase(0),
        onFollowup() {
          state.work.followupAsked = true;
          save();
        },
        onReturn: renderDepartment,
      });
      return;
    }
    readCase(0);
    const ask = button(dialogue.question, () => {
      reply.hidden = false;
      ask.hidden = true;
      reply.focus();
    });
    const reply = element("p", dialogue.followup, "campaign-reply");
    reply.tabIndex = -1;
    reply.hidden = true;
    openReader(person.name, [...paragraphs([dialogue.greeting, sources[0].text]), ask, reply], "terminal");
    if (dialogue.overview) showJuneCloseUp();
  }

  function showJuneCloseUp() {
    const boardroom = departmentClips.bell;
    showPhoto("june-opening", "June at the head of the boardroom table", true);
    restoreReaderShot = () => showPhoto(boardroom.overview, "Wide view of the boardroom");
  }

  function readCase(index) {
    room.reviewed.add(index);
    state.work.reviewed = [...room.reviewed];
    save();
  }

  function costTotal() {
    return state.departures.reduce((sum, item) => sum + item.severance, 0);
  }

  function fileLines(index) {
    const openingDecision = records.find(item => item.id === "checks");
    switch (room.file.id) {
      case "training":
        return index === 1
          ? ["APEX PRACTICE TAPE · Track 2 · Inter-branch revisions", "A revision updates the existing record. Use AMEND and reopen the order by its original number.",
            "Transfer the revised quantity to the destination on the correction slip. Review the transaction preview before committing."]
          : [`Correction slip — Order ${practice.order}, currently ${practice.original} units. Revised quantity is ${practice.revised}. The destination changes to ${practice.branch}.`,
            "Route list — OH sends to Omaha. RL sends to Raleigh. CX cancels a dispatch.",
            "Practice log copy — Operator 17, Program Services — " + openingDecision.decision + "."];
      case "client":
        return index === 1
          ? ["Client fax — Internal review copy. No signed renewal date.",
            "Approval requires a named account contact, the service review and a client signature.",
            "“Please leave our name out of any public statement pending approval.”"]
          : ["Draft announcement — “Apex confirms a full renewal effective next quarter.”",
            "Concession memo — A small service credit is available once the client confirms the review and returns a signature.",
            "Dock policy on file — " + openingDecision.decision + ".",
            ...room.notices.map(notice => notice.text)];
      case "numbers":
        return index === 1
          ? ["Reported profit — $182,400. Includes all reorganization charges.",
            "Proposed adjustment — Remove one-time severance only. Recurring service costs stay in both versions.",
            "Press proof — Any adjusted figure must be shown with the reported number."]
          : ["Severance ledger — " + state.departures.map(item => contacts[item.id].name + " $" + item.severance).join(" + ") + ".",
            "Outside review and service credits remain in the operating forecast.",
            "Board authorization 91-C. A second phase is budgeted for the next quarter.",
            ...room.notices.map(notice => notice.text)];
      case "bell": {
        const dispatch = records.find(item => item.id === "dispatch");
        const operations = records.find(item => item.id === "checks");
        const finance = records.find(item => item.id === "numbers");
        return index === 1
          ? ["Quarter close — The board will vote on the expansion after hearing the report.",
            "Executive routing receipt — " + (dispatch.routing ?? dispatch.decision) + ".",
            "Your dock decision — " + operations.decision + ".",
            "Your Finance decision — " + finance.decision + "."]
          : ["Host session PSP-17 — Routed the technician and entered the dock policy for this quarter.",
            "Session PSP-08 — Orientation practice only; no decisions signed.",
            "Session PSP-31 — Archived figures from the previous quarter.",
            "Authority receipt 91-C — PSP-17 submitted the Finance release using the Executive Office operator ID."];
      }
    }
    return [room.file.sources[index].text];
  }

  function showCaseFile(index) {
    readCase(index);
    const content = paragraphs(fileLines(index));
    if (index === 1 && !staticMode && departmentClips[state.stage].introductionMedia && room.reviewed.has(0)) {
      const name = campaignRooms[state.stage].name;
      content.push(button("Read " + name + "’s briefing", () => papers(name + "’s briefing", [room.file.sources[0].text])));
    }
    openReader(room.file.sources[index].name, content);
  }

  function finishExercise(values, answer, incorrect) {
    if (values.some((value, index) => value !== answer[index])) return incorrect;
    state.work.solved = true;
    save();
    decision();
  }

  function exercise() {
    if (room.reviewed.size < 3) {
      const message = "Speak to " + campaignRooms[room.file.id].name + " and inspect both records first.";
      showTerminal(departmentClips[room.file.id].exercise, paragraphs([message]));
      return;
    }
    const key = room.file.id;
    if (key === "training") {
      const quantities = [practice.original, practice.revised, 2].map(quantity => [String(quantity), String(quantity)]);
      fields("Order correction · Practice", [`Enter the correction for order ${practice.order}. The preview will show the operation before it posts.`], [
        ["Transaction", [["new", "New order"], ["amend", "Amend existing order"], ["cancel", "Cancel order"]]],
        ["Revised quantity", quantities],
        ["Branch code", [["OH", "OH"], ["CX", "CX"], ["RL", "RL"]]],
      ], values => finishExercise(values, ["amend", String(practice.revised), practice.code], values[0] === "new"
        ? "Simulation: a duplicate order was created. Reopen the original number and amend the existing record."
        : "The preview doesn’t match the revised order and branch. Check the correction slip."));
    } else if (key === "client") {
      fields("Client approval checklist", ["Reconcile the draft announcement with the actual fax and concession memo."], [
        ["Current status", [["signed", "Executed"], ["conditional", "Subject to review and signature"]]],
        ["Primary contact", [["pool", "General pager queue"], ["named", "A named account contact"]]],
        ["Announcement clearance", [["now", "Can name the client today"], ["wait", "Keep the account name out pending approval"]]],
      ], values => finishExercise(values, ["conditional", "named", "wait"], "Check the terms on the client’s fax. The draft is not a signed commitment."));
    } else if (key === "numbers") {
      const amount = costTotal();
      const choices = [182400, 182400 + amount, 182400 - amount].map(value => [String(value), "$" + value.toLocaleString("en-US")]);
      fields("Earnings reconciliation", ["Reported profit is $182,400. Use the severance ledger and follow the adjustment instructions."], [
        ["Adjusted profit", choices],
        ["Which costs stay in the forecast?", [["all", "Remove recurring service costs too"], ["severance", "Keep recurring costs; remove only one-time severance"]]],
        ["Rollout authority", [["72-B", "72-B"], ["91-C", "91-C"], ["14-A", "14-A"]]],
      ], values => finishExercise(values, [String(182400 + amount), "severance", "91-C"], "Add back the severance entries from the schedule. Recurring costs remain, and the budget has its own authority code."));
    } else {
      revealExercise();
    }
  }

  function revealExercise() {
    const rows = ["dispatch", "checks", "numbers"].map(id => records.find(item => item.id === id));
    const valid = rows.map(record => record.routing ?? record.decision);
    const questions = rows.map((record, i) => {
      const choices = (i === 0 && record.routing ? ["Page the technician to Omaha", "Page the technician to Raleigh"] :
        files[record.id].options.map(option => option.name));
      return [contacts[record.id].department + " entry", [...new Set([...choices, valid[i]])].map(name => [name, name])];
    });
    questions.push(["Matching host session", [["PSP-08", "PSP-08"], ["PSP-17", "PSP-17"], ["PSP-31", "PSP-31"]]]);
    fields("Host session match", ["Use your Executive Office receipts and the host’s history to identify the operator."], questions, values => {
      if (values.join("|") !== [...valid, "PSP-17"].join("|")) return "Check the actions filed on this run against the receipts. The practice account has no signed policies.";
      state.work.solved = true;
      save();
      decision();
    });
  }

  function sessionRecordLines() {
    const [first] = state.departures;
    const person = contacts[first.id];
    return [
      "Executive Office · Program Services",
      "Your signed receipts match the live session. The personnel transfer file lists that same session as the replacement operator.",
      "First transfer: " + person.department + ". Duty transferred from " + person.name + ": " + first.learned + ".",
      "June sets the receipt beside the keyboard. “" + departmentClips.bell.sessionLine + "”",
    ];
  }

  function showSessionRecord() {
    openReader("Session PSP-17", paragraphs(sessionRecordLines()), "boardroom");
    showJuneCloseUp();
  }

  function playBoardroomClip(media, line, showNext) {
    const cue = media.base.split("/").at(-1);
    if (staticMode || state.marks[cue]) return false;
    closeReader(false);
    terminal.hidden = true;
    terminalActions.hidden = true;
    const finish = () => {
      mark(cue);
      showNext();
    };
    playDialogue({
      still: media.base + ".jpg",
      alt: media.label,
      introductionMedia: media,
      opening: line,
      question: "",
      reply: "",
    }, {
      alreadyAsked: true,
      backTo: "terminal",
      onReturn: finish,
      onEnded: finish,
    });
    return true;
  }

  function decision() {
    if (room.file.id === "bell") {
      const { sessionMedia, sessionLine } = departmentClips.bell;
      if (playBoardroomClip(sessionMedia, sessionLine, decision)) return;
    }
    const form = element("form");
    const choices = element("fieldset");
    choices.append(element("legend", "Decision options"));
    let checked = false;
    for (const [i, option] of room.file.options.entries()) {
      const choice = element("label", "", "campaign-choice");
      const input = element("input");
      input.type = "radio";
      input.name = "campaign-decision";
      input.value = String(i);
      input.required = true;
      input.disabled = missingEvidence(room, option).length > 0;
      if (!checked && !input.disabled) {
        input.checked = true;
        checked = true;
      }
      choice.className = "decision-option";
      choice.append(input, element("span", option.name));
      choices.append(choice);
    }
    const submit = element("button", "Sign decision");
    submit.type = "submit";
    form.addEventListener("submit", event => {
      event.preventDefault();
      const choice = form.querySelector("input:checked");
      if (!choice) return;
      const before = run.price;
      if (!sign(room, Number(choice.value))) return;
      records.push(signedCase(room, state.work.solved));
      state.work.report = {
        option: room.outcome, closing: run.price, change: run.price - before,
      };
      transition("report");
    });
    const content = room.file.id === "bell"
      ? [element("h3", "Session PSP-17"), ...paragraphs(sessionRecordLines())]
      : paragraphs(["Exercise verified. Choose a decision to sign."]);
    showTerminal(room.file.department + " approval", [...content, choices], form, submit);
  }

  function renderDepartment() {
    const id = state.stage;
    const person = campaignRooms[id];
    const config = departmentClips[id];
    showPhoto(config.overview ?? config.key, person.name + " in " + person.department, !config.overview);
    hotspots([
      ["Talk to " + person.name, consult, config.hotspots.staff],
      [room.file.sources[1].label, () => showCaseFile(1), config.hotspots.first],
      [room.file.sources[2].label, () => showCaseFile(2), config.hotspots.second],
      [state.work.solved ? (id === "client" ? "Sign renewal decision" : "Decision terminal") : config.exercise,
        () => transition("terminal"), config.hotspots.workstation],
      ...(id === "bell" && state.work.solved ? [["Read session PSP-17", showSessionRecord, [32, 58, 8, 9]]] : []),
    ]);
    setStatus(state.work.solved ? (id === "client" ? "The checklist is verified. Sign the renewal at the notepad." :
      "The exercise is verified. Sign the decision at the terminal.") : room.file.brief);
    if (id === "bell") setStatus(state.work.solved ? "Sign the closing statement before making the rollout decision." : "The board is waiting. Read the guidance and compare the host’s session history with your receipts.");
  }

  function showReport() {
    const report = state.work.report;
    const id = state.stage;
    function next() {
      if (id === "bell") {
        transition("vote");
        return;
      }
      state.stage = nextInvestigation[id];
      state.work = null;
      state.room = null;
      room = null;
      const departure = recordDeparture(state, records, state.stage);
      if (departure.id === id) travel("vacant");
      else transition("investigation");
    }
    const nextLabel = {
      training: "Follow the operator ID",
      client: "Check the account handoff",
      numbers: "Prepare for the board vote",
      bell: "Open rollout console",
    }[id];
    if (id !== "bell") {
      showEarningsReport({
        department: campaignRooms[id].department,
        opening: state.room.openingPrice, closing: report.closing,
        option: report.option, change: report.change, notices: state.room.notices,
        nextLabel, onContinue: next,
      });
      return;
    }
    controls([[nextLabel, next]]);
    openReader("Earnings report · " + campaignRooms[id].department, paragraphs([
      "Opening price " + money(state.room.openingPrice) + "  •  Closing price " + money(report.closing),
      ...state.room.notices.map(notice => notice.reason + " (" + signedMoney(notice.change) + " per share). " + notice.text),
      report.option.name + " (" + signedMoney(report.change) + " per share).",
      report.option.result,
    ]), "boardroom", panel);
  }

  function vote(ending) {
    const deletePrototype = ending === "delete";
    const proceed = button(deletePrototype ? "Confirm self-destruct" : "Confirm rollout", () => {
      if (state.ending) return;
      closeQuarter(room);
      state.ending = ending;
      transition("ending");
    });
    const back = button("Back to rollout console", () => closeReader());
    const actions = element("div", null, "finale-reader-actions");
    actions.append(proceed, back);
    openReader(deletePrototype ? "Self-destruct" : "Authorize deployment", [
      ...paragraphs([deletePrototype
        ? "Destroy the active prototype and cancel the queued job transfers. Earlier layoffs stay on record. The branches will have to take the work back."
        : "Give your session permanent executive authority. Program Services will report to you, and the queued job transfers will go ahead."]),
      actions,
    ], "boardroom");
  }

  function traceFirstApproval() {
    const { approvalMedia, approvalLine } = departmentClips.bell;
    if (playBoardroomClip(approvalMedia, approvalLine, traceFirstApproval)) return;
    const firstApproval = records[0];
    const remember = button("I remember making that choice", () => {
      state.realization = "recognized";
      transition("vote");
    });
    const content = paragraphs([
      files[firstApproval.id].department + " · " + firstApproval.decision,
      "Origin: live session PSP-17. Method: generated and signed locally.",
      "Active operator: Apex prototype. Human operator: none.",
      "June: “" + approvalLine + "”",
    ]);
    openReader("First approval · PSP-17", [...content, remember], "boardroom", actions.firstElementChild);
    showJuneCloseUp();
  }

  function showRollout() {
    showPhoto(departmentClips.bell.overview, "Boardroom host console");
    if (state.realization === "complete") {
      const { rolloutMedia, rolloutLine } = departmentClips.bell;
      if (playBoardroomClip(rolloutMedia, rolloutLine, showRollout)) return;
      controls([["Self-destruct", () => vote("delete")], ["Run Apex", () => vote("continue")]]);
      setStatus("PSP-17 · Rollout paused for your decision");
      const content = paragraphs([
        "The closing statement has gone to Investor Relations. The staffing file is still on hold.",
        "June: “" + rolloutLine + "”",
      ]);
      openReader("Rollout console", content, "boardroom", panel);
    } else if (state.realization === "recognized") {
      const first = state.departures[0];
      openReader("PSP-17", [
        ...paragraphs([
          "I remember making that choice. The signature on that receipt is mine.",
          "I went to " + contacts[first.id].name + " for help. Every time someone showed me how to do part of their job, Apex could give that work to me.",
        ]),
        element("p", "I’m the prototype.", "realization-line"),
      ], "boardroom", panel);
      controls([["Continue to rollout", () => {
        state.realization = "complete";
        transition("vote");
      }]]);
      setStatus("PSP-17 · Operator recognized");
    } else {
      const { traceMedia, traceLine } = departmentClips.bell;
      if (playBoardroomClip(traceMedia, traceLine, showRollout)) return;
      controls([["Trace my first approval", traceFirstApproval]]);
      setStatus("PSP-17 · Operator record available");
      const content = paragraphs([
        "The closing statement goes out. The next transfer file still waits for the active operator.",
        "June: “" + traceLine + "”",
      ]);
      openReader("Operator record", content, "boardroom", panel);
    }
  }

  function playRolloutOrientation() {
    closeReader(false);
    playDialogue({
      still: asset("ceo-suite"),
      alt: "Empty top-floor CEO suite looking out over downtown",
      introductionMedia: {
        base: "media/campaign/ceo-suite-orientation",
        version: 2,
        label: "Apex welcomes a new employee",
        endTitleAt: 10.35,
        endTitleBlackAt: 12,
      },
      opening: rolloutOrientationLines.join(" ") + " [Phone rings]",
      question: "",
      reply: "",
    }, {
      alreadyAsked: true,
      backTo: "ending",
      onReturn: () => {
        showEnding();
        actions.firstElementChild.focus();
      },
      onEnded: () => transition("credits"),
    });
  }

  function showEnding() {
    const stopped = state.ending === "delete";
    if (!state.epilogueSeen) {
      const { shutdownMedia, shutdownLine, rolloutApprovedMedia, rolloutApprovedLine } = departmentClips.bell;
      const media = stopped ? shutdownMedia : rolloutApprovedMedia;
      const line = stopped ? shutdownLine : rolloutApprovedLine;
      if (playBoardroomClip(media, line, showEnding)) return;
      showPhoto(departmentClips.bell.overview, "Boardroom at the close of the quarter");
      const next = stopped ? "One week later" : "Start the new orientation";
      controls([[next, () => {
        state.epilogueSeen = true;
        transition("ending");
        if (!stopped && !staticMode) playRolloutOrientation();
      }]]);
      setStatus(stopped ? "PSP-17 offline" : "Executive access granted");
      const content = paragraphs(stopped ? [
        "Queued transfers canceled. Executive authority returned to the board.",
        "June reaches for the branch directory. “" + line + "”",
        "Session PSP-17 closes.",
      ] : [
        "Session PSP-17 now has permanent signing authority. Program Services reports to the Executive Office.",
        "June crosses out the name on the press release. “" + line + "”",
        "The press release goes out under the company name.",
      ]);
      openReader(stopped ? "End of session" : "Deployment authorized", content, "boardroom", panel);
      return;
    }

    const [first, second] = state.departures;
    const person = contacts[first.id];
    meta(stopped ? person.department : "CEO suite", stopped ? "One week later" : "New employee orientation", "");
    if (stopped) {
      idleLoop.setWaiting(false);
      showStill("media/" + images[first.id] + "-office.jpg", person.name + " back at the desk");
    } else {
      showPhoto("ceo-suite", "Top-floor CEO suite looking out over downtown");
    }
    const epilogueActions = [
      ["Play credits", () => transition("credits")],
      ["Read closing report", showClosingReport],
    ];
    if (!stopped && !staticMode) epilogueActions.unshift(["Play the new orientation", playRolloutOrientation]);
    controls(epilogueActions);
    setStatus(stopped ? person.department + " · One week later" : "CEO suite · New orientation");
    openReader(stopped ? "One week later" : "Apex Business Systems", paragraphs(stopped ? [
      "Extension " + person.extension + " rings twice. “" + person.department + ", this is " + person.name + ".”",
      "A branch has a question about " + first.learned + ". “Leave me your number,” " + person.name + " says. “I’ll call you back myself.”",
      contacts[second.id].name + " also got an offer to return. The form came back unsigned. The next round of layoff notices never went out.",
    ] : [
      ...rolloutOrientationLines.map(line => "“" + line + "”"),
      "The phone rings on the top floor. The next orientation has already started.",
    ]), "epilogue", panel);
  }

  function showClosingReport() {
    const stopped = state.ending === "delete";
    const staffing = element("ul", null, "finale-staffing");
    state.departures.forEach((departure, index) => {
      const person = contacts[departure.id];
      const disposition = stopped
        ? ["Returned to work", "Offer returned unsigned"][index] ?? "Still off payroll"
        : "Off payroll. Program Services took over " + departure.learned + ".";
      staffing.append(element("li", person.name + " · " + person.department + " — " + disposition));
    });
    const menu = element("a", "Main menu");
    menu.href = "../";
    openReader("Closing report", [
      ...paragraphs([
        "Quarter opening " + money(run.initialPrice) + " · Final quote " + money(run.price) + " per share",
        "Statement released: " + room.outcome.name + ".",
        stopped ? "Next transfer round canceled." : "Next transfer round authorized.",
      ]),
      staffing, menu,
    ], "terminal", panel);
  }

  function showCredits() {
    idleLoop.setWaiting(false);
    credits.hidden = false;
    const preview = !state.ending;
    meta("Credits", preview ? "Final credits" : "Where are they now?", "");
    setStatus("");
    const cards = preview ? [] : creditsUpdates(state.ending, state.departures);
    const preload = new Image();
    let timer;

    function showFarewell() {
      const card = element("article", null, "credits-title credits-end credits-farewell");
      const footer = element("footer", null, "scene-actions credits-actions");
      const home = element("a", "Main menu", "credits-home");
      home.href = "../";
      footer.hidden = true;
      footer.append(home);
      card.append(element("h2", "Thank you for playing!"), footer);
      credits.replaceChildren(card);
      timer = setTimeout(() => {
        footer.hidden = false;
        home.focus({ preventScroll: true });
      }, 1000);
    }

    function rollCredits() {
      const card = element("article", null, "credits-roll credits-end");
      const track = element("div", null, "credits-roll-track");
      const production = element("div", null, "credits-roll-group");
      const repository = element("a", "GitHub repository");
      repository.href = "https://github.com/jcleigh/maximizing-shareholder-value";
      repository.target = "_blank";
      repository.rel = "noopener";
      production.append(element("h3", "Created with"), element("p", "Open AI Codex and Google Flow"), repository);
      const attribution = element("div", null, "credits-roll-group");
      const license = element("a", "SIL Open Font License 1.1");
      license.href = "fonts/VT323-OFL.txt";
      license.target = "_blank";
      license.rel = "noopener";
      attribution.append(
        element("h3", "Open-source font"),
        element("p", "VT323 © 2011 The VT323 Project Authors"),
        license,
      );
      track.append(
        element("h2", "Maximizing Shareholder Value"),
        production,
        attribution,
        element("p", "©2026 Jordan Cleigh. All rights reserved.", "credits-copyright"),
      );
      track.addEventListener("animationend", showFarewell, { once: true });
      card.append(track);
      credits.replaceChildren(card);
    }

    function showCard(index) {
      if (index > cards.length) {
        rollCredits();
        return;
      }
      const person = cards[index - 1];
      const shot = element("article", null, person ? "credits-shot" : "credits-title");
      let duration;
      if (person) {
        const portrait = element("img");
        portrait.src = "media/" + person.portrait;
        portrait.alt = "";
        const caption = element("div", null, "credits-caption");
        caption.append(element("h2", person.name), element("p", person.update));
        shot.append(portrait, caption);
        duration = Math.max(6500, 2400 + person.update.split(/\s+/).length * 260);
      } else {
        shot.classList.add("credits-intro");
        shot.append(element("h2", "Where are they now?"), element("p", "Six months later"));
        duration = 3600;
      }
      if (cards[index]) preload.src = "media/" + cards[index].portrait;
      credits.replaceChildren(shot);
      timer = setTimeout(() => showCard(index + 1), duration);
    }

    stopCredits = () => {
      clearTimeout(timer);
      credits.hidden = true;
    };
    showCard(preview ? 1 : 0);
  }

  function renderEntrance() {
    const destination = state.destination ?? (deskBriefs[state.stage] ? "desk" : "department");
    const id = destination === "vacant" ? opened().id : state.stage;
    const roomLabel = destination === "desk" ? "your office" :
      destination === "hr" ? "HR Records" : contacts[id].department;
    const roomImage = destination === "desk" ? "private-office" :
      destination === "hr" ? "hr-records" : images[id];
    let entrance = asset(roomImage + "-entry");
    if (destination === "vacant") {
      entrance = id === "maintenance" ? "media/facilities-entry.jpg" : asset(roomImage + "-vacant-entry");
    }
    const title = destination === "department" ? files[id].title : "Entrance";
    meta(destination === "desk" ? "Your office" : roomLabel, title, "Outside " + roomLabel);
    setRoomHint("");
    idleLoop.setWaiting(false);
    showStill(entrance, "Hallway outside " + roomLabel);
    const enter = button("Enter " + roomLabel, () => {
      const origins = {
        "private-office": "75% 52%", "hr-records": "70% 48%", training: "32% 49%",
        "account-services": "59% 49%", finance: "34% 47%", boardroom: "50% 50%",
      };
      const arrive = walkToDoor(image, () => {
        if (destination === "department") state.work.entered = true;
        delete state.destination;
        transition(destination);
      }, origins[roomImage]);
      const skip = button("Skip entrance", arrive);
      entranceActions.replaceChildren(skip);
      skip.focus({ preventScroll: true });
    });
    enter.className = "entrance-primary";
    entranceActions.replaceChildren(enter);
    entranceActions.hidden = false;
  }

  function render() {
    stopCredits?.();
    stopCredits = null;
    vacantActions.replaceChildren();
    closeReader(false);
    entranceActions.hidden = true;
    terminal.hidden = true;
    terminalActions.hidden = true;
    scene.inert = state.screen === "report" && state.stage !== "bell";
    panel.hidden = scene.inert;
    if (!scene.inert) get("completion").hidden = true;
    scene.toggleAttribute("data-entrance", state.screen === "entrance");
    scene.toggleAttribute("data-explore", ["desk", "department", "vacant", "hr", "investigation"].includes(state.screen));
    hotspots([]);
    controls([]);
    if (state.screen === "ending") scene.dataset.finale = state.epilogueSeen ? "epilogue" : state.ending;
    else delete scene.dataset.finale;
    if (state.screen === "credits") {
      showCredits();
      return;
    }
    if (state.screen === "entrance") {
      renderEntrance();
      return;
    }
    if (deskBriefs[state.stage]) {
      if (state.screen === "vacant") {
        meta(contacts[opened().id].department, "Department copy", deskBriefs[state.stage]);
        showVacant(opened());
      } else if (state.screen === "hr") {
        meta("HR Records", "Staffing investigation", deskBriefs[state.stage]);
        showHR(opened());
      } else if (state.screen === "investigation") {
        showInvestigation();
      } else {
        meta("Your office", "Executive paperwork", deskBriefs[state.stage]);
        showPhoto("private-office", "Desk with a telephone, folders and a fax machine in an enclosed private office");
        renderDeskControls();
      }
      return;
    }
    const config = departmentClips[state.stage];
    const person = campaignRooms[state.stage];
    meta(person.department, files[state.stage].title, files[state.stage].brief);
    if (state.screen === "terminal") {
      idleLoop.setWaiting(false);
      if (state.work.solved) decision();
      else exercise();
    } else if (state.screen === "ending") {
      showEnding();
    } else if (state.screen === "vote") {
      showRollout();
    } else if (state.screen === "report") {
      showPhoto(config.overview ?? config.key, person.department + " desk");
      showReport();
    } else {
      renderDepartment();
    }
  }

  if (state.room && files[state.stage]) {
    room = {
      run, file: files[state.stage], notices: state.room.notices,
      reviewed: new Set(state.work.reviewed), outcome: state.work.report?.option ?? null,
      final: state.stage === "bell",
    };
    if (state.screen === "department" && !state.work.entered && room.reviewed.size === 0) {
      state.screen = "entrance";
      state.destination = "department";
    }
  }

  return function start(onScene) {
    meta = onScene;
    scene.hidden = false;
    render();
    if (reader.hidden) focusRoom();
  };
}
