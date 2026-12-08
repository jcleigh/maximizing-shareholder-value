import { createIdleLoop } from "./idle-loop.mjs";
import { bindSingleClipTransport } from "./tape-transport.mjs";
import { bindCaptions } from "./caption-settings.mjs?v=2";
import { createSceneAmbience } from "./scene-ambience.mjs";
import { walkToDoor } from "./entrance-motion.mjs?v=3";
import { dispatchCircuit, itPortChart } from "./puzzle-clues.mjs";

const get = id => document.getElementById(id);

export function createDispatchDetour({ showView, showPaper, approachServiceDesk, returnToServiceDesk, onProgress, puzzleSeed, staticMode = false }) {
  const sandraView = get("outage-conversation-view");
  const outageVideo = get("outage-video");
  const outageIdle = get("outage-idle");
  const idleLoop = createIdleLoop(outageIdle);
  const outageStill = get("outage-still");
  const outagePlayback = get("outage-playback");
  const [outageTrack, restorationTrack] = outageVideo.textTracks;
  const outageCc = get("outage-cc");
  const outageCcText = get("outage-cc-text");
  const transcript = get("outage-transcript");
  const goToIt = get("go-to-it");
  const leaveRestoration = get("leave-restoration");
  const entranceView = get("it-entrance-view");
  const entrance = get("it-entrance");
  const entranceStill = get("it-entrance-still");
  const enterButton = get("enter-it");
  const skipButton = get("skip-it-entrance");
  const officeView = get("it-office-view");
  const panelView = get("it-panel-view");
  const office = get("it-office-image");
  const officeIdleVideo = get("it-office-idle");
  const officeIdleLoop = createIdleLoop(officeIdleVideo);
  const emptyOffice = get("it-office-empty");
  const talkToPaul = get("it-talk");
  const paulPortrait = get("it-conversation-image");
  const paulVideo = get("paul-video");
  const paulIdleVideo = get("paul-idle");
  const paulIdleLoop = createIdleLoop(paulIdleVideo);
  const paulView = get("it-conversation-view");
  const paulTrack = paulVideo.textTracks[0];
  const paulCaption = get("paul-caption");
  const paulPlayback = get("paul-playback");
  const paulTranscript = get("paul-transcript");
  const form = get("it-form");
  const ports = get("it-ports");
  const test = get("it-test");
  const feedback = get("it-feedback");
  const returnButton = get("it-return");
  const officeReturnButton = get("it-office-return");
  const openPanelButton = get("it-open-panel");
  const chart = itPortChart(puzzleSeed);
  const [dispatchPort] = chart.find(([, circuit]) => circuit === dispatchCircuit);
  get("it-dispatch-circuit").textContent = dispatchCircuit;
  get("it-port-circuits").querySelectorAll("td").forEach((cell, index) => {
    cell.textContent = chart[index][1];
  });
  const evidence = new Set();
  let phase = "armed";
  let skipStillEntrance;
  const { update: updateAmbience, stop: stopAmbience } = createSceneAmbience({
    url: "media/it-mainframe-hum.wav",
    canPlay() {
      if (staticMode) return false;
      const readingTranscript = !paulView.hidden && paulTranscript.open && paulVideo.paused;
      return !paulVideo.muted && (!officeView.hidden || !panelView.hidden || readingTranscript);
    },
  });

  // If autoplay is blocked after the entrance, retry on the next interaction.
  get("scene-workspace").addEventListener("click", updateAmbience);
  paulVideo.addEventListener("volumechange", updateAmbience);

  function updatePanel() {
    const ready = evidence.size === 3;
    const repaired = phase === "repaired";
    get("it-requirements").hidden = ready;
    get("it-instruction").hidden = !ready || repaired;
    openPanelButton.hidden = !ready;
    ports.disabled = !ready || repaired;
    test.disabled = ports.disabled || !form.querySelector("input:checked");
    test.hidden = repaired;
    returnButton.hidden = !repaired;
    officeReturnButton.hidden = !repaired;
  }

  function showOffice() {
    entrance.pause();
    paulVideo.pause();
    paulIdleLoop.setWaiting(false);
    paulPlayback.open = false;
    paulTranscript.open = false;
    showView("it-office", "it-office-view");
    officeIdleLoop.setWaiting(phase === "it");
  }

  function updatePaulCaptions() {
    const text = Array.from(paulTrack.activeCues ?? [], cue => cue.text).join("\n");
    paulCaption.firstElementChild.textContent = text;
    paulCaption.hidden = paulVideo.hidden || paulTranscript.open || !text;
  }

  function showPaulTranscript() {
    paulVideo.hidden = true;
    paulPortrait.hidden = false;
    paulPlayback.hidden = true;
    paulTranscript.open = true;
    paulIdleLoop.setWaiting(!paulView.hidden);
    updatePaulCaptions();
  }

  function playPaul() {
    stopAmbience();
    paulIdleLoop.setWaiting(false);
    paulVideo.play().catch(() => {
      if (paulVideo.error) showPaulTranscript();
    });
  }

  paulTrack.addEventListener("cuechange", updatePaulCaptions);
  bindSingleClipTransport(paulVideo, "paul", get("it-conversation-actions"), playPaul);
  paulVideo.addEventListener("error", showPaulTranscript);
  paulVideo.addEventListener("ended", () => {
    if (!paulView.hidden) showOffice();
  });
  bindCaptions(get("paul-cc"), () => [paulTrack], updatePaulCaptions);
  paulTranscript.addEventListener("toggle", () => {
    if (paulTranscript.open) paulVideo.pause();
    paulIdleLoop.setWaiting(!paulView.hidden && (paulTranscript.open || paulVideo.hidden));
    updatePaulCaptions();
    updateAmbience();
  });

  function playOutage() {
    transcript.open = false;
    idleLoop.setWaiting(false);
    outageVideo.play().catch(() => {
      if (outageVideo.error) showTranscript();
    });
  }

  function showTranscript() {
    const next = phase === "returning" ? leaveRestoration : goToIt;
    const restoreFocus = outagePlayback.contains(document.activeElement);
    outageVideo.hidden = true;
    outageStill.hidden = false;
    outagePlayback.hidden = true;
    outagePlayback.open = false;
    transcript.open = true;
    outageCcText.hidden = true;
    next.hidden = false;
    idleLoop.setWaiting(phase === "briefing");
    if (restoreFocus) next.focus({ preventScroll: true });
  }

  function showSandraScene() {
    const returning = phase === "returning";
    const hasVideo = outageVideo.hasAttribute("src") && !outageVideo.error;
    const next = returning ? leaveRestoration : goToIt;
    sandraView.setAttribute("aria-label", returning ? "Sandra thanks you for getting dispatch back online" : "Sandra reports the outage");
    outageVideo.setAttribute("aria-label", sandraView.getAttribute("aria-label"));
    get("outage-line").hidden = returning;
    get("restoration-line").hidden = !returning;
    outageVideo.hidden = !hasVideo;
    outageStill.hidden = hasVideo;
    outagePlayback.hidden = !hasVideo;
    outagePlayback.open = false;
    transcript.open = !hasVideo;
    goToIt.hidden = returning || hasVideo;
    leaveRestoration.hidden = !returning || hasVideo;
    updateOutageCaptions();
    showView("outage-conversation", hasVideo ? "outage-playback-toggle" : next.id);
    if (hasVideo) playOutage();
    else idleLoop.setWaiting(!returning);
  }

  function setSandraMedia(returning) {
    outageStill.src = outageStill.dataset.src;
    if (staticMode) return;
    for (const track of outageVideo.querySelectorAll("track[data-src]")) {
      if (!track.hasAttribute("src")) track.src = track.dataset.src;
    }
    outageVideo.poster = outageStill.src;
    const source = returning ? outageVideo.dataset.restorationSrc : outageVideo.dataset.src;
    if (source) outageVideo.src = source;
    else outageVideo.removeAttribute("src");
    outageVideo.load();
  }

  function finishReturn() {
    if (phase !== "returning") return;
    outageVideo.pause();
    outagePlayback.open = false;
    transcript.open = false;
    phase = "restored";
    returnToServiceDesk();
  }

  bindSingleClipTransport(outageVideo, "outage", get("outage-actions"), playOutage);
  outageVideo.addEventListener("seeking", () => idleLoop.setWaiting(false));
  outageVideo.addEventListener("error", () => {
    if (phase === "briefing" || phase === "returning") showTranscript();
  });
  outageVideo.addEventListener("ended", () => {
    if (phase === "returning") {
      finishReturn();
      return;
    }
    if (phase !== "briefing") return;
    goToIt.hidden = false;
    idleLoop.setWaiting(true);
    if (outagePlayback.contains(document.activeElement)) {
      outagePlayback.open = false;
      goToIt.focus({ preventScroll: true });
    }
  });
  transcript.addEventListener("toggle", () => {
    if (transcript.open && !sandraView.hidden) {
      outageVideo.pause();
      const next = phase === "returning" ? leaveRestoration : goToIt;
      next.hidden = false;
    }
    updateOutageCaptions();
  });
  function updateOutageCaptions() {
    const track = phase === "returning" ? restorationTrack : outageTrack;
    const text = Array.from(track.activeCues ?? [], cue => cue.text).join("\n");
    outageCcText.firstElementChild.textContent = text;
    outageCcText.hidden = !text || transcript.open || outageVideo.hidden;
  }
  outageTrack.addEventListener("cuechange", updateOutageCaptions);
  restorationTrack.addEventListener("cuechange", updateOutageCaptions);
  bindCaptions(outageCc, () => [outageTrack, restorationTrack], updateOutageCaptions);

  function prepareIt() {
    outageVideo.pause();
    outagePlayback.open = false;
    transcript.open = false;
    idleLoop.setWaiting(false);
    office.src = office.dataset.src;
    emptyOffice.src = emptyOffice.dataset.src;
    paulPortrait.src = paulPortrait.dataset.src;
    entranceStill.src = "media/it-entry.jpg?v=2";
    if (staticMode) return;
    officeIdleVideo.src = officeIdleVideo.dataset.src;
    paulIdleVideo.src = paulIdleVideo.dataset.src;
    paulVideo.poster = paulPortrait.src;
    paulVideo.src = paulVideo.dataset.src;
    const track = paulVideo.querySelector("track");
    track.src = track.dataset.src;
    entrance.poster = entranceStill.src;
    entrance.src = "media/it-entry.mp4?v=2";
  }

  function showItEntrance() {
    enterButton.disabled = false;
    skipButton.hidden = true;
    entrance.hidden = staticMode;
    entranceStill.hidden = !staticMode;
    showView("it-entrance", "enter-it");
  }

  function finishItEntrance() {
    if (enterButton.disabled && !entranceView.hidden) showOffice();
  }

  function walkStillEntrance() {
    if (!enterButton.disabled || entranceView.hidden || skipStillEntrance) return;
    entrance.hidden = true;
    entranceStill.hidden = false;
    skipStillEntrance = walkToDoor(entranceStill, () => {
      skipStillEntrance = undefined;
      finishItEntrance();
    });
  }

  function enterIt() {
    phase = "it";
    prepareIt();
    showItEntrance();
  }

  function showPanel() {
    officeIdleLoop.setWaiting(false);
    showView("it-panel", "it-panel-title");
  }

  function markRepaired() {
    phase = "repaired";
    officeIdleLoop.setWaiting(false);
    office.hidden = true;
    emptyOffice.hidden = false;
    talkToPaul.hidden = true;
    feedback.textContent = "Dispatch link restored. Paul is heading upstairs with a replacement lead.";
    updatePanel();
  }

  function showReturn() {
    phase = "returning";
    setSandraMedia(true);
    showSandraScene();
  }

  goToIt.addEventListener("click", () => {
    if (phase === "briefing") enterIt();
  });
  leaveRestoration.addEventListener("click", finishReturn);
  enterButton.addEventListener("click", () => {
    enterButton.disabled = true;
    skipButton.hidden = false;
    skipButton.focus();
    if (staticMode || matchMedia("(prefers-reduced-motion: reduce)").matches || entrance.error) {
      walkStillEntrance();
    } else {
      entrance.play().catch(walkStillEntrance);
    }
  });
  skipButton.addEventListener("click", () => (skipStillEntrance ?? finishItEntrance)());
  entrance.addEventListener("ended", finishItEntrance);
  entrance.addEventListener("error", walkStillEntrance);

  talkToPaul.addEventListener("click", () => {
    if (phase !== "it") return;
    officeIdleLoop.setWaiting(false);
    evidence.add("technician");
    updatePanel();
    showView("it-conversation", "leave-it-conversation");
    if (staticMode || paulVideo.error) {
      showPaulTranscript();
      return;
    }
    paulVideo.currentTime = 0;
    paulVideo.hidden = false;
    paulPortrait.hidden = true;
    playPaul();
  });
  get("leave-it-conversation").addEventListener("click", showOffice);
  for (const item of ["log", "map"]) {
    get("it-" + item).addEventListener("click", () => {
      evidence.add(item);
      updatePanel();
      onProgress();
      showPaper(get("it-" + item + "-dialog"));
    });
  }
  for (const button of [get("it-rack"), openPanelButton]) {
    button.addEventListener("click", showPanel);
  }
  get("it-back").addEventListener("click", showOffice);
  form.addEventListener("change", () => {
    feedback.textContent = "";
    updatePanel();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (phase !== "it" || evidence.size !== 3) return;
    const port = new FormData(form).get("port");
    if (!port) return;
    if (port !== dispatchPort) {
      feedback.textContent = "Dispatch is still offline. Check the circuit ID against the port chart.";
      return;
    }
    markRepaired();
    onProgress();
    returnButton.focus({ preventScroll: true });
  });
  for (const button of [returnButton, officeReturnButton]) {
    button.addEventListener("click", () => {
      if (phase !== "repaired") return;
      approachServiceDesk(showReturn);
    });
  }

  return {
    enterIt,
    updateAmbience,
    get restored() { return phase === "restored"; },
    snapshot() {
      return { phase, evidence: [...evidence] };
    },
    restore(saved, view) {
      phase = saved.phase;
      if (phase === "armed" || phase === "restored") return false;
      if (phase === "failed" || phase === "briefing") {
        phase = "briefing";
        if (!staticMode) outageIdle.src = outageIdle.dataset.src;
        setSandraMedia(false);
        showSandraScene();
      } else if (phase === "returning") {
        showReturn();
      } else {
        prepareIt();
        for (const item of saved.evidence) evidence.add(item);
        if (phase === "repaired") markRepaired();
        else updatePanel();
        if (phase === "repaired" && view === "entrance") approachServiceDesk(showReturn);
        else if (view === "it-entrance") showItEntrance();
        else if (view === "it-panel") showPanel();
        else showOffice();
      }
      return true;
    },
    interrupt() {
      if (phase !== "armed") return false;
      phase = "failed";
      if (!staticMode) outageIdle.src = outageIdle.dataset.src;
      setSandraMedia(false);
      showView("dispatch-failure", "dispatch-error");
      setTimeout(() => {
        phase = "briefing";
        showSandraScene();
      }, 2300);
      return true;
    },
    hint(view) {
      if (view === "dispatch-failure") return "The dispatch terminal has lost its connection.";
      if (view === "outage-conversation") {
        return phase === "returning" ? "Dispatch is back online. Check in with Sandra." : "Hear Sandra’s request, then go to IT.";
      }
      if (view === "it-entrance") return "Follow the basement corridor to IT.";
      if (view === "it-conversation") return "Paul can bring up a replacement lead once you find the loose connection.";
      if (view === "it-office" || view === "it-panel") {
        if (phase === "repaired") return "The link is back. Go to Service Desk to finish dispatching the technician.";
        if (evidence.size === 3) return "Use the patch panel to test the port listed for Sandra’s circuit.";
        return "Talk to Paul and compare the incident log with the port chart.";
      }
    },
  };
}
