import { createIdleLoop } from "./idle-loop.mjs";
import { tapeTime } from "./tape-transport.mjs";
import { bindCaptions } from "./caption-settings.mjs?v=2";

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
const endTitle = document.querySelector("#tape-end-title");
const clips = [opening, followup];
const conversation = document.querySelector("#conversation-view");
const conversationActions = document.querySelector("#conversation-actions");
const portrait = document.querySelector("#conversation-still");
const idleVideo = document.querySelector("#conversation-idle");
const idleLoop = createIdleLoop(idleVideo);
let showingWrittenReply = false;
let activeClip = opening;
let canAskFollowup = false;
let endTitleAt = Infinity;
let endTitleBlackAt = Infinity;
export let followupAsked = false;

function updateTransport() {
  const playing = !showingWrittenReply && !activeClip.paused && !activeClip.ended;
  endTitle.hidden = opening.hidden || activeClip !== opening || opening.currentTime < endTitleAt;
  endTitle.toggleAttribute("data-blackout", !endTitle.hidden && opening.currentTime >= endTitleBlackAt);
  conversationActions.dataset.playing = String(playing);
  tapeLabel.textContent = playing ? "Pause" : "Play";
  tapeSymbol.textContent = playing ? "Ⅱ" : "▶";
  tapeCounter.textContent = `${tapeTime(activeClip.currentTime)} / ${tapeTime(activeClip.duration)}`;
  question.disabled = playing || !canAskFollowup || followupAsked;
  question.hidden = question.disabled;
}

function updateCaptions() {
  const cues = showingWrittenReply ? [] : activeClip.textTracks[0].activeCues;
  const text = Array.from(cues ?? [], (cue) => cue.text).join("\n");
  captionLayer.firstElementChild.textContent = text;
  captionLayer.hidden = !text;
}

function showMediaError(clip) {
  if (showingWrittenReply || clip !== activeClip) return;
  captionLayer.hidden = true;
  status.textContent = "The clip could not play. You can retry or read the transcript.";
  status.hidden = false;
  if (clip === opening) canAskFollowup = true;
  updateTransport();
}

async function resume() {
  const clip = activeClip;
  idleLoop.setWaiting(false);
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
  showingWrittenReply = !clip.hasAttribute("src");
  opening.hidden = showingWrittenReply || clip !== opening;
  followup.hidden = showingWrittenReply || clip !== followup;
  portrait.hidden = !showingWrittenReply;
  captionLayer.hidden = true;
  status.hidden = true;
  playback.hidden = showingWrittenReply;
  if (clip === followup) answer.hidden = false;

  if (showingWrittenReply) {
    playback.open = false;
    transcript.open = true;
    finishConsultation();
    return;
  }
  transcript.open = false;
  activeClip = clip;
  clip.currentTime = 0;
  updateTransport();
  void resume();
}

function watchClipCaptions(clip) {
  clip.textTracks[0].addEventListener("cuechange", () => {
    if (clip === activeClip) updateCaptions();
  });
}

function setClipMedia(clip, media) {
  // Use a fresh track so the browser cannot reuse cues from the previous room.
  const previousTrack = clip.querySelector("track");
  const mode = previousTrack.track.mode;
  const track = previousTrack.cloneNode();
  track.removeAttribute("src");
  previousTrack.replaceWith(track);
  track.track.mode = mode;
  watchClipCaptions(clip);
  if (media) {
    const version = media.version ? "?v=" + media.version : "";
    clip.src = media.base + ".mp4" + version;
    clip.poster = media.base + ".jpg" + version;
    track.src = media.base + ".vtt" + version;
    clip.setAttribute("aria-label", media.label);
  } else {
    clip.removeAttribute("src");
    clip.load();
  }
}

export function setConversation({ still, idle, alt, introductionMedia, replyMedia, opening: introduction, question: prompt, reply }, { alreadyAsked = false } = {}) {
  pauseConversation();
  if (idle) idleVideo.src = idle;
  else idleVideo.removeAttribute("src");
  canAskFollowup = false;
  followupAsked = alreadyAsked;
  showingWrittenReply = false;
  activeClip = opening;
  endTitleAt = introductionMedia?.endTitleAt ?? Infinity;
  endTitleBlackAt = introductionMedia?.endTitleBlackAt ?? Infinity;
  setClipMedia(opening, introductionMedia);
  setClipMedia(followup, replyMedia);
  followup.hidden = true;
  captionLayer.hidden = true;
  status.hidden = true;
  answer.hidden = true;
  portrait.src = still;
  portrait.alt = alt;
  document.querySelector("#opening-copy").textContent = introduction;
  question.textContent = prompt;
  document.querySelector("#followup-question").textContent = prompt;
  document.querySelector("#followup-copy").textContent = reply;
  updateTransport();
}

function finishConsultation() {
  if (!conversation.hidden && (showingWrittenReply || (activeClip === opening && opening.ended))) {
    idleLoop.setWaiting(true);
  }
  canAskFollowup = true;
  updateTransport();
  conversation.dispatchEvent(new Event("consulted"));
}

export function pauseConversation() {
  activeClip.pause();
  idleLoop.setWaiting(false);
  playback.open = false;
  transcript.open = false;
}

for (const clip of clips) {
  watchClipCaptions(clip);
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
  idleLoop.setWaiting(false);
  activeClip.currentTime = 0;
  updateTransport();
});
tapeMute.addEventListener("click", () => {
  const muted = tapeMute.getAttribute("aria-pressed") !== "true";
  for (const clip of clips) clip.muted = muted;
  tapeMute.setAttribute("aria-pressed", String(muted));
});
bindCaptions(tapeCaptions, () => clips.map(clip => clip.textTracks[0]), updateCaptions);
updateTransport();
