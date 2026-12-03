const opening = document.querySelector("#opening");
const followup = document.querySelector("#followup");
const start = document.querySelector("#start");
const question = document.querySelector("#question");
const back = document.querySelector("#leave-conversation");
const playback = document.querySelector("#playback");
const transcript = document.querySelector("#transcript");
const answer = document.querySelector("#answer");
const status = document.querySelector("#status");
const tapePlay = document.querySelector("#tape-play");
const tapeSymbol = document.querySelector("#tape-symbol");
const tapeLabel = document.querySelector("#tape-label");
const tapeRewind = document.querySelector("#tape-rewind");
const tapeMute = document.querySelector("#tape-mute");
const tapeCaptions = document.querySelector("#tape-captions");
const tapeCounter = document.querySelector("#tape-counter");
const captionLayer = document.querySelector("#tape-caption");
const clips = [opening, followup];
const conversation = document.querySelector("#conversation-view");
let activeClip = opening;
let canAskFollowup = false;
export let followupAsked = false;

function tapeTime(seconds) {
  if (!Number.isFinite(seconds)) return "--:--";
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainder = String(Math.floor(seconds % 60)).padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function updateTransport() {
  const playing = !activeClip.paused && !activeClip.ended;
  tapeLabel.textContent = playing ? "Pause" : "Play";
  tapeSymbol.textContent = playing ? "Ⅱ" : "▶";
  tapeCounter.textContent = `${tapeTime(activeClip.currentTime)} / ${tapeTime(activeClip.duration)}`;
  question.disabled = playing || !canAskFollowup || followupAsked;
  question.hidden = question.disabled;
}

function updateCaptions() {
  const cues = activeClip.textTracks[0].activeCues;
  const text = Array.from(cues ?? [], (cue) => cue.text).join("\n");
  captionLayer.firstElementChild.textContent = text;
  captionLayer.hidden = !text;
}

function showMediaError(clip) {
  if (clip !== activeClip) return;
  captionLayer.hidden = true;
  status.textContent = "The clip could not play. You can retry or read the transcript.";
  status.hidden = false;
  if (clip === opening) canAskFollowup = true;
  updateTransport();
}

async function resume() {
  const clip = activeClip;
  if (clip.error) {
    clip.load();
  }
  try {
    await clip.play();
  } catch (error) {
    if (error.name !== "AbortError") showMediaError(clip);
  }
}

export function playConversation(clip = opening) {
  activeClip.pause();
  opening.hidden = clip !== opening;
  followup.hidden = clip !== followup;
  activeClip = clip;
  captionLayer.hidden = true;
  status.hidden = true;
  if (clip === followup) answer.hidden = false;

  clip.currentTime = 0;
  updateTransport();
  void resume();
}

function finishConsultation() {
  canAskFollowup = true;
  updateTransport();
  conversation.dispatchEvent(new Event("consulted"));
}

export function pauseConversation() {
  activeClip.pause();
  playback.open = false;
  transcript.open = false;
}

for (const clip of clips) {
  const track = clip.textTracks[0];
  track.mode = "disabled";
  track.addEventListener("cuechange", () => {
    if (clip === activeClip) updateCaptions();
  });
  clip.addEventListener("error", () => showMediaError(clip));
  clip.addEventListener("ended", finishConsultation);
  clip.addEventListener("playing", () => {
    if (clip === activeClip) status.hidden = true;
  });
  for (const event of ["play", "pause", "ended", "timeupdate", "loadedmetadata"]) {
    clip.addEventListener(event, () => {
      if (clip === activeClip) updateTransport();
    });
  }
}
if (opening.error) showMediaError(opening);
transcript.addEventListener("toggle", () => {
  if (transcript.open) {
    activeClip.pause();
    finishConsultation();
  }
});
start.addEventListener("click", () => playConversation());
question.addEventListener("click", () => {
  followupAsked = true;
  back.focus({ preventScroll: true });
  playConversation(followup);
  conversation.dispatchEvent(new Event("followup-asked"));
});
tapePlay.addEventListener("click", () => {
  if (activeClip.paused || activeClip.ended) void resume();
  else activeClip.pause();
});
tapeRewind.addEventListener("click", () => {
  activeClip.pause();
  activeClip.currentTime = 0;
  updateTransport();
});
tapeMute.addEventListener("click", () => {
  const muted = tapeMute.getAttribute("aria-pressed") !== "true";
  for (const clip of clips) clip.muted = muted;
  tapeMute.setAttribute("aria-pressed", String(muted));
});
tapeCaptions.addEventListener("click", () => {
  const enabled = tapeCaptions.getAttribute("aria-pressed") !== "true";
  for (const clip of clips) clip.textTracks[0].mode = enabled ? "hidden" : "disabled";
  tapeCaptions.setAttribute("aria-pressed", String(enabled));
  updateCaptions();
});
updateTransport();
