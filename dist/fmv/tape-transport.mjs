export function tapeTime(seconds) {
  if (!Number.isFinite(seconds)) return "--:--";
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainder = String(Math.floor(seconds % 60)).padStart(2, "0");
  return `${minutes}:${remainder}`;
}

export function bindSingleClipTransport(video, prefix, actions, onPlay) {
  const control = name => document.getElementById(prefix + "-" + name);
  const play = control("play");
  const counter = control("counter");

  function update() {
    const playing = !video.paused && !video.ended;
    actions.dataset.playing = String(playing);
    play.textContent = playing ? "Ⅱ Pause" : "▶ Play";
    counter.textContent = `${tapeTime(video.currentTime)} / ${tapeTime(video.duration)}`;
  }

  play.addEventListener("click", () => {
    if (video.paused || video.ended) onPlay();
    else video.pause();
  });
  control("rewind").addEventListener("click", () => {
    video.pause();
    video.currentTime = 0;
  });
  control("mute").addEventListener("click", event => {
    video.muted = !video.muted;
    event.currentTarget.setAttribute("aria-pressed", String(video.muted));
  });
  for (const event of ["play", "pause", "ended", "timeupdate", "loadedmetadata", "emptied"]) {
    video.addEventListener(event, update);
  }
}
