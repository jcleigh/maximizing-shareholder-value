import { createIdleLoop } from "./idle-loop.mjs";
import { bindSingleClipTransport } from "./tape-transport.mjs";

const get = id => document.getElementById(id);

export function createDispatchDetour({ showView, showPaper, returnToServiceDesk }) {
  const sandraView = get("outage-conversation-view");
  const outageVideo = get("outage-video");
  const outageIdle = get("outage-idle");
  const idleLoop = createIdleLoop(outageIdle);
  const outageStill = get("outage-still");
  const outagePlayback = get("outage-playback");
  const outageTrack = outageVideo.textTracks[0];
  const outageCc = get("outage-cc");
  const outageCcText = get("outage-cc-text");
  outageTrack.mode = "disabled";
  const transcript = get("outage-transcript");
  const goToIt = get("go-to-it");
  const leaveRestoration = get("leave-restoration");
  const entrance = get("it-entrance");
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
  paulTrack.mode = "disabled";
  const form = get("it-form");
  const ports = get("it-ports");
  const test = get("it-test");
  const feedback = get("it-feedback");
  const returnButton = get("it-return");
  const officeReturnButton = get("it-office-return");
  const openPanelButton = get("it-open-panel");
  const evidence = new Set();
  let phase = "armed";
  let ambienceContext;
  let ambienceBuffer;
  let ambienceSource;

  function canPlayAmbience() {
    const readingTranscript = !paulView.hidden && paulTranscript.open && paulVideo.paused;
    return !paulVideo.muted && (!officeView.hidden || !panelView.hidden || readingTranscript);
  }

  function stopAmbience() {
    if (!ambienceSource) return;
    ambienceSource.stop();
    ambienceSource.disconnect();
    ambienceSource = undefined;
  }

  async function loadAmbience() {
    const response = await fetch("media/it-mainframe-hum.wav");
    if (!response.ok) throw new Error("IT ambience could not load");
    return ambienceContext.decodeAudioData(await response.arrayBuffer());
  }

  async function updateAmbience() {
    if (!canPlayAmbience()) {
      stopAmbience();
      return;
    }
    if (ambienceSource) return;
    try {
      ambienceContext ??= new AudioContext();
      // Resume during the interaction, before waiting for the audio file.
      const resumed = ambienceContext.resume();
      ambienceBuffer ??= loadAmbience().catch(error => {
        ambienceBuffer = undefined;
        throw error;
      });
      const [buffer] = await Promise.all([ambienceBuffer, resumed]);
      if (!canPlayAmbience() || ambienceSource) return;
      const source = ambienceContext.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(ambienceContext.destination);
      source.start();
      ambienceSource = source;
    } catch {
      // Keep the scene usable if the browser blocks or cannot decode ambience.
    }
  }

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
  get("paul-cc").addEventListener("click", event => {
    const enabled = paulTrack.mode === "disabled";
    paulTrack.mode = enabled ? "hidden" : "disabled";
    event.currentTarget.setAttribute("aria-pressed", String(enabled));
    updatePaulCaptions();
  });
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
    outageVideo.poster = outageStill.src;
    const track = outageVideo.querySelector("track");
    const source = returning ? outageVideo.dataset.restorationSrc : outageVideo.dataset.src;
    const captions = returning ? track.dataset.restorationSrc : track.dataset.src;
    if (source) outageVideo.src = source;
    else outageVideo.removeAttribute("src");
    if (captions) track.src = captions;
    else track.removeAttribute("src");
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
    const text = Array.from(outageTrack.activeCues ?? [], cue => cue.text).join("\n");
    outageCcText.firstElementChild.textContent = text;
    outageCcText.hidden = !text || transcript.open || outageVideo.hidden;
  }
  outageTrack.addEventListener("cuechange", updateOutageCaptions);
  outageCc.addEventListener("click", () => {
    const enabled = outageTrack.mode === "disabled";
    outageTrack.mode = enabled ? "hidden" : "disabled";
    outageCc.setAttribute("aria-pressed", String(enabled));
    updateOutageCaptions();
  });

  function enterIt() {
    phase = "it";
    outageVideo.pause();
    outagePlayback.open = false;
    transcript.open = false;
    idleLoop.setWaiting(false);
    office.src = office.dataset.src;
    officeIdleVideo.src = officeIdleVideo.dataset.src;
    emptyOffice.src = emptyOffice.dataset.src;
    paulPortrait.src = paulPortrait.dataset.src;
    paulIdleVideo.src = paulIdleVideo.dataset.src;
    paulVideo.poster = paulPortrait.src;
    paulVideo.src = paulVideo.dataset.src;
    const track = paulVideo.querySelector("track");
    track.src = track.dataset.src;
    entrance.poster = "media/it-entry.jpg?v=2";
    entrance.src = "media/it-entry.mp4?v=2";
    showView("it-entrance", "skip-it-entrance");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      entrance.play().catch(() => {});
    }
  }

  goToIt.addEventListener("click", () => {
    if (phase === "briefing") enterIt();
  });
  leaveRestoration.addEventListener("click", finishReturn);
  entrance.addEventListener("ended", showOffice);
  get("skip-it-entrance").addEventListener("click", showOffice);

  talkToPaul.addEventListener("click", () => {
    if (phase !== "it") return;
    officeIdleLoop.setWaiting(false);
    evidence.add("technician");
    updatePanel();
    showView("it-conversation", "leave-it-conversation");
    if (paulVideo.error) {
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
      showPaper(get("it-" + item + "-dialog"));
    });
  }
  for (const button of [get("it-rack"), openPanelButton]) {
    button.addEventListener("click", () => {
      officeIdleLoop.setWaiting(false);
      showView("it-panel", "it-panel-title");
    });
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
    if (port !== "B3") {
      feedback.textContent = "Dispatch is still offline. Check the circuit ID against the port chart.";
      return;
    }
    phase = "repaired";
    office.hidden = true;
    emptyOffice.hidden = false;
    talkToPaul.hidden = true;
    feedback.textContent = "Dispatch link restored. Paul Keller is heading upstairs with a replacement lead.";
    updatePanel();
    returnButton.focus({ preventScroll: true });
  });
  for (const button of [returnButton, officeReturnButton]) {
    button.addEventListener("click", () => {
      if (phase !== "repaired") return;
      phase = "returning";
      setSandraMedia(true);
      showSandraScene();
    });
  }

  return {
    enterIt,
    updateAmbience,
    get restored() { return phase === "restored"; },
    interrupt() {
      if (phase !== "armed") return false;
      phase = "failed";
      outageIdle.src = outageIdle.dataset.src;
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
        return "Talk to Paul Keller and compare the incident log with the port chart.";
      }
    },
  };
}
