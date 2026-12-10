export function createIdleLoop(video) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let waiting = false;

  function update() {
    if (waiting && video.hasAttribute("src") && !reducedMotion.matches) {
      video.play().catch(() => {
        if (video.paused) video.classList.remove("is-playing");
      });
    } else {
      video.pause();
      video.classList.remove("is-playing");
    }
  }

  video.addEventListener("playing", () => {
    if (waiting && !reducedMotion.matches) video.classList.add("is-playing");
  });
  video.addEventListener("error", () => video.classList.remove("is-playing"));
  reducedMotion.addEventListener("change", update);

  return {
    setWaiting(active) {
      waiting = active;
      update();
    },
  };
}
