import { advance, closeQuarter, createRoom, missingEvidence, modules, money, sign, signedMoney } from "../game.mjs?v=5";
import { bindCaptions } from "./caption-settings.mjs?v=2";
import { createIdleLoop } from "./idle-loop.mjs";
import { campaignRooms, contacts, recordDeparture, signedCase } from "./campaign-state.mjs";
import { archiveVideos, departmentClips, departureEvidence, deskBriefs, images, namesFor, nextAssignment, nextInvestigation } from "./campaign-content.mjs";

const files = Object.fromEntries(modules.flatMap(module => module.cases).map(file => [file.id, file]));
const get = id => document.getElementById(id);
const asset = name => "media/campaign/" + name + ".jpg";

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

export function createCampaign({ run, records, state, save }) {
  const image = get("campaign-image");
  const idle = get("campaign-idle");
  const idleLoop = createIdleLoop(idle);
  const scene = get("campaign-view");
  const panel = get("campaign-panel");
  const reader = get("campaign-reader");
  const heading = get("campaign-reader-heading");
  const body = get("campaign-reader-body");
  const readerContent = get("campaign-reader-content");
  const archive = get("campaign-archive");
  const status = get("campaign-status");
  const actions = get("campaign-buttons");
  const hotspotLayer = get("campaign-hotspots");
  const film = get("campaign-film");
  const filmTrack = film.querySelector("track");
  const caption = get("campaign-caption");
  const tapePlay = get("campaign-play");
  const disconnectTone = new Audio("media/campaign/disconnected.wav");
  disconnectTone.preload = "none";
  disconnectTone.volume = 0.5;
  const opened = () => state.departures.find(item => item.checkpoint === state.stage);
  let room;
  let lastFocus;
  let meta;
  let currentReport;

  filmTrack.track.addEventListener("cuechange", () => {
    const lines = Array.from(filmTrack.track.activeCues ?? [], cue => cue.text);
    caption.textContent = lines.join("\n");
    caption.hidden = !lines.length || film.hidden;
  });
  bindCaptions(get("campaign-cc"), () => [filmTrack.track], () => {
    caption.hidden = filmTrack.track.mode === "disabled" || !caption.textContent || film.hidden;
  });
  tapePlay.addEventListener("click", () => {
    if (film.paused) film.play().catch(() => setStatus("The archived video could not play. Its transcript is below."));
    else film.pause();
  });
  get("campaign-rewind").addEventListener("click", () => {
    film.pause();
    film.currentTime = 0;
  });
  film.addEventListener("play", () => { tapePlay.textContent = "Ⅱ Pause"; });
  film.addEventListener("pause", () => { tapePlay.textContent = "▶ Play"; });

  function setStatus(text) {
    status.textContent = text;
  }

  function closeReader(restoreFocus = true) {
    if (!reader.hidden) film.pause();
    disconnectTone.pause();
    reader.hidden = true;
    if (restoreFocus) (lastFocus?.isConnected ? lastFocus : panel).focus({ preventScroll: true });
  }

  function openReader(title, content, kind = "paper", sourceFocus = document.activeElement) {
    lastFocus = sourceFocus;
    film.pause();
    disconnectTone.pause();
    film.hidden = true;
    archive.hidden = true;
    caption.hidden = true;
    caption.textContent = "";
    get("campaign-cc").hidden = true;
    heading.textContent = title;
    body.replaceChildren(...content);
    reader.dataset.kind = kind;
    reader.hidden = false;
    readerContent.scrollTop = 0;
    heading.focus();
  }

  function paragraphs(lines) {
    return lines.map(line => element("p", line));
  }

  function papers(title, lines) {
    openReader(title, paragraphs(lines));
  }

  get("campaign-close").addEventListener("click", () => closeReader());
  reader.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeReader();
    }
  });

  function showPhoto(name, alt, animate = false) {
    image.onerror = () => {
      image.onerror = null;
      image.src = "media/" + (name === "hr-records" ? "service-desk-records.jpg" : "orientation.jpg");
    };
    image.src = asset(name);
    image.alt = alt;
    const wanted = animate ? "media/campaign/" + name + "-idle.mp4" : "";
    if (wanted && idle.getAttribute("src") !== wanted) idle.src = wanted;
    idleLoop.setWaiting(animate);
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
    panel.focus({ preventScroll: true });
  }

  function mark(key, value = true) {
    state.marks[key] = value;
    save();
  }

  function fields(title, intro, questions, resolve) {
    const form = element("form", "", "campaign-form");
    for (const [label, choices] of questions) {
      const row = element("label", label);
      const select = element("select");
      const blank = element("option", "Choose…");
      blank.value = "";
      select.append(blank);
      for (const [value, description] of choices) {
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
    form.append(submit, feedback);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const values = [...form.querySelectorAll("select")].map(select => select.value);
      feedback.textContent = resolve(values) ?? "";
    });
    openReader(title, [...paragraphs(intro), form], state.screen === "department" ? "terminal" : "paper");
  }

  function showArchive(departure) {
    const source = archiveVideos[departure.id];
    const line = files[departure.id].sources[0].text;
    openReader("Earlier consultation · " + contacts[departure.id].name, paragraphs([
      "Recorded during the original visit.",
      line,
    ]), "terminal");
    if (source) {
      film.src = "media/" + source + ".mp4";
      filmTrack.src = "media/" + source + ".vtt";
      film.hidden = false;
      archive.hidden = false;
      get("campaign-cc").hidden = false;
    }
  }

  function firstPhone(departure) {
    const person = contacts[departure.id];
    if (!state.marks.called) mark("called");
    papers("Extension " + person.extension, [
      "You dial " + person.name + "’s extension from the signed decision.",
      "Three tones. The number you have dialed is no longer in service.",
    ]);
    disconnectTone.currentTime = 0;
    if (!get("opening").muted) disconnectTone.play().catch(() => {});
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
    const list = [];
    if (state.stage === "first") {
      list.push(["Call " + person.name, () => firstPhone(departure)]);
      if (state.marks.called) list.push(["Visit " + person.department, () => transition("vacant")]);
      if (state.marks["read-" + departure.reference]) list.push(["Read HR fax", () => firstFax(departure)]);
      list.push(["File the paperwork", fileEvidence]);
      controls(list);
      hotspots([
        ["Desk phone", () => firstPhone(departure), [13, 67, 18, 20]],
        ["Paperwork", fileEvidence, [37, 74, 28, 21]],
        ...(state.marks.called ? [["Visit " + person.department, () => transition("vacant"), [11, 10, 25, 54]]] : []),
        ...(state.marks["read-" + departure.reference] ? [["Read HR fax", () => firstFax(departure), [72, 55, 26, 27]]] : []),
      ]);
      setStatus(state.marks["read-" + departure.reference]
        ? "The return copy is on your desk. Read HR’s reply and file the evidence."
        : state.marks.called ? "Check the office in person." : deskBriefs.first);
    } else {
      list.push(["Visit " + person.department, () => transition("vacant")]);
      list.push(["Check " + (state.stage === "second" ? "HR Records" : "the staffing file"), () => transition("hr")]);
      list.push(["Compare records", fileEvidence]);
      controls(list);
      hotspots([
        ["Visit " + person.department, () => transition("vacant"), [11, 10, 25, 54]],
        ["Compare records", fileEvidence, [37, 74, 28, 21]],
        ["Staffing file", () => transition("hr"), [72, 55, 26, 27]],
      ]);
      setStatus(deskBriefs[state.stage]);
    }
  }

  function fileEvidence() {
    const departure = opened();
    const person = contacts[departure.id];
    const initial = state.stage === "first";
    if (!state.marks["read-" + departure.reference] || !state.marks[initial ? "firstFax" : "verified-" + state.stage]) {
      papers("Executive filing copy", [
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
        ["learned", departure.learned],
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
        choice("program", "Apex Program Services"),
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
    const read = () => {
      mark("read-" + departure.reference);
      papers(person.records, departureEvidence(departure));
    };
    const back = () => transition("desk");
    showPhoto(images[departure.id] + "-vacant", "Vacant desk in " + person.department);
    controls([[person.records, read], ["Earlier consultation", () => showArchive(departure)], ["Back to your office", back]]);
    hotspots([[person.records, read, [24, 57, 57, 32]]]);
    setStatus(person.name + "’s chair is empty. The department copy is still on the desk.");
  }

  function showHR(departure) {
    const person = contacts[departure.id];
    const prior = state.departures.at(-2);
    const readHR = () => {
      mark("hr-" + state.stage);
      papers("Staffing file", [
        "Routing entry " + departure.reference + " — " + person.name + ", extension " + person.extension + ".",
        "Payroll register — " + namesFor(state.departures).join(", ") + ".",
        "Prior routing entry " + prior.reference + " and current entry " + departure.reference + " share approval " + departure.authorization + ".",
        "Human Resources reply — The entry is final. Please acknowledge receipt and continue your assigned work.",
        ...(state.stage === "audit" ? ["Account handover — Correspondence for transferred roles now goes to Apex Program Services. The current account terms stay on file."] : []),
        ...(state.stage === "final" ? ["Board packet — Further transfers await the approval vote. This file lists the roles whose departures have already taken effect."] : []),
      ]);
    };
    const verify = () => {
      if (!state.marks["hr-" + state.stage]) {
        setStatus("Open the staffing file before updating the routing book.");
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
        mark("verified-" + state.stage);
        transition("desk");
      });
    };
    showPhoto("hr-records", "Records counter and filing cabinets");
    const reportId = { audit: "client", final: "numbers" }[state.stage];
    const report = records.find(item => item.id === reportId);
    controls([["Read staffing file", readHR], ["Verify routing book", verify],
      ...(report ? [["Read signed decision", () => papers("Signed decision", [report.decision])]] : []),
      ["Back to your office", () => transition("desk")]]);
    hotspots([["Staffing file", readHR, [18, 54, 39, 36]], ["Routing book", verify, [57, 50, 29, 35]]]);
    setStatus("Human Resources · Match the extension change to the routing book.");
  }

  function startCase(id) {
    advance(run);
    const openingPrice = run.price;
    room = createRoom(run);
    if (room.file.id !== id) throw new Error("Unexpected department in the FMV campaign");
    state.stage = id;
    state.work = { reviewed: [], solved: false, report: null };
    state.room = { notices: room.notices, openingPrice };
    transition("department");
  }

  function consult() {
    const { id, sources } = room.file;
    const person = campaignRooms[id];
    readCase(0);
    const worriedLine = {
      training: "I heard what happened after the tour. They told us to keep the sessions running.",
      client: "People upstairs keep asking for copies of our notes. I’d like to know who reads them.",
      numbers: "They want the severance line out of the headline. They’ve already got another list.",
      bell: "I watched them set up that monitor. Wait until you see which session the board asked to review.",
    }[id];
    const ask = button("Ask a follow-up", () => {
      reply.hidden = false;
      ask.hidden = true;
      reply.focus();
    });
    const reply = element("p", departmentClips[id].followup, "campaign-reply");
    reply.tabIndex = -1;
    reply.hidden = true;
    openReader(person.name, [...paragraphs([worriedLine, sources[0].text]), ask, reply], "terminal");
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
          : ["Correction slip — Order 4816, currently 8 units. Revised quantity is 6. The destination changes to Raleigh.",
            "Route list — OH sends to Omaha. RL sends to Raleigh. CX cancels a dispatch.",
            "The practice log shows earlier work entered by Program Services: " + openingDecision.decision + "."];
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
    papers(room.file.sources[index].name, fileLines(index));
  }

  function finishExercise(values, answer, incorrect) {
    if (values.some((value, index) => value !== answer[index])) return incorrect;
    state.work.solved = true;
    save();
    closeReader();
    renderDepartment();
    panel.focus({ preventScroll: true });
  }

  function exercise() {
    if (room.reviewed.size < 3) {
      setStatus("Speak to " + campaignRooms[room.file.id].name + " and inspect both records first.");
      return;
    }
    const key = room.file.id;
    if (key === "training") {
      fields("Order correction · Practice", ["Enter the correction for order 4816. The preview will show the operation before it posts."], [
        ["Transaction", [["new", "New order"], ["amend", "Amend existing order"], ["cancel", "Cancel order"]]],
        ["Revised quantity", [["8", "8"], ["6", "6"], ["2", "2"]]],
        ["Branch code", [["OH", "OH"], ["CX", "CX"], ["RL", "RL"]]],
      ], values => finishExercise(values, ["amend", "6", "RL"], values[0] === "new"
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
      openReader("Session PSP-17", paragraphs([
        "OPERATOR — EXECUTIVE OFFICE",
        "ACCOUNT TYPE — APEX PROTOTYPE",
        "SOURCE OF DECISIONS — SESSION PSP-17",
        "June: “Those are your approvals. All of them. The prototype is you.”",
        "The host took the work you learned and routed it to Program Services. Human Resources used the transfer file to decide which jobs to eliminate.",
        "The board is waiting for this quarter’s closing statement and the rollout decision.",
      ]), "terminal", panel);
      renderDepartment();
    });
  }

  function decision() {
    if (!state.work.solved) {
      setStatus("Verify the exercise before signing the policy.");
      return;
    }
    const form = element("form", "", "campaign-form");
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
      choice.append(input, element("span", option.name));
      form.append(choice);
    }
    const submit = element("button", "Sign decision");
    submit.type = "submit";
    form.append(submit);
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
    openReader(room.file.department + " approval", [form], "terminal");
  }

  function renderDepartment() {
    const id = state.stage;
    const person = campaignRooms[id];
    const config = departmentClips[id];
    showPhoto(config.key, person.name + " at the " + person.department + " desk", true);
    const items = [
      ["Talk to " + person.name, consult],
      [room.file.sources[1].label, () => showCaseFile(1)],
      [room.file.sources[2].label, () => showCaseFile(2)],
      [config.exercise, exercise],
    ];
    if (state.work.solved) items.push(["Decision terminal", decision]);
    controls(items);
    hotspots([
      [...items[0], [17, 24, 43, 36]],
      [...items[1], [16, 63, 31, 24]],
      [...items[2], [49, 62, 32, 25]],
    ]);
    setStatus(state.work.solved ? "The exercise is verified. Sign the decision at the terminal." : room.file.brief);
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
      recordDeparture(state, records, state.stage);
      transition("desk");
    }
    controls([[id === "bell" ? "Open rollout console" : "Return to your office", next]]);
    openReader("Earnings report · " + campaignRooms[id].department, paragraphs([
      "Opening price " + money(state.room.openingPrice) + "  •  Closing price " + money(report.closing),
      ...state.room.notices.map(notice => notice.reason + " (" + signedMoney(notice.change) + " per share). " + notice.text),
      report.option.name + " (" + signedMoney(report.change) + " per share).",
      report.option.result,
    ]), "terminal", panel);
  }

  function vote(ending) {
    const deletePrototype = ending === "delete";
    const proceed = button(deletePrototype ? "Confirm self-delete" : "Confirm rollout", () => {
      if (state.ending) return;
      closeQuarter(room);
      state.ending = ending;
      transition("ending");
    });
    openReader(deletePrototype ? "Self-delete prototype" : "Authorize deployment", [
      ...paragraphs([deletePrototype
        ? "This session will end. The planned job transfers will be canceled, and Apex will have to hand work back to people."
        : "Apex will expand the transfers under your authority. Program Services will take control of company operations."]),
      proceed,
    ], "terminal");
  }

  function showEnding() {
    const former = namesFor(state.departures);
    const [first, second] = former;
    const stopped = state.ending === "delete";
    if (stopped) {
      idleLoop.setWaiting(false);
      image.onerror = null;
      image.src = "media/" + images[state.departures[0].id] + "-office.jpg";
      image.alt = first + " back at the desk";
    } else {
      showPhoto("boardroom", "The boardroom after the vote");
    }
    controls([["Read closing report", showEnding]]);
    hotspots([]);
    setStatus(stopped ? "Rollout canceled." : "Apex Program Services is now in charge.");
    const lines = stopped ? [
      "HOST SESSION CLOSED · EXPANSION CANCELED",
      "A week later, " + first + "’s extension rings again. The office offered the job back, and " + first + " accepted.",
      second + " also received an offer. The return form came back unsigned.",
      "The remaining staff keep the jobs scheduled for transfer. The files still record the earlier departures.",
    ] : [
      "APEX ORIENTATION · NEW EDITION",
      "“Welcome to the world’s first AI-powered corporation.”",
      "Program Services reports to you. The next staffing transfer has been authorized.",
      "The duties taken from " + former.join(", ") + " are already on your desk.",
    ];
    const menu = element("a", "Main menu");
    menu.href = "../";
    openReader(stopped ? "End of session" : "Apex Program Services", [
      ...paragraphs([...lines, "Final quote — " + money(run.price) + " per share."]), menu,
    ], "terminal", panel);
  }

  function render() {
    closeReader(false);
    hotspots([]);
    controls([]);
    if (deskBriefs[state.stage]) {
      meta("Your office", "Executive paperwork", deskBriefs[state.stage]);
      if (state.screen === "vacant") {
        showVacant(opened());
      } else if (state.screen === "hr") {
        showHR(opened());
      } else {
        showPhoto("private-office", "Desk with a telephone, folders and a fax machine in an enclosed private office");
        renderDeskControls();
      }
      return;
    }
    const config = departmentClips[state.stage];
    const person = campaignRooms[state.stage];
    meta(person.department, files[state.stage].title, files[state.stage].brief);
    if (state.screen === "ending") {
      showEnding();
    } else if (state.screen === "vote") {
      showPhoto(config.key, "Boardroom host console");
      controls([["Self-delete", () => vote("delete")], ["Run Apex", () => vote("continue")]]);
      setStatus("Apex is waiting for a rollout decision.");
    } else if (state.screen === "report") {
      showPhoto(config.key, person.department + " desk");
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
  }

  return function start(onScene) {
    meta = onScene;
    scene.hidden = false;
    render();
    if (reader.hidden) panel.focus({ preventScroll: true });
  };
}
