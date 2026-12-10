// Match the original 640 × 480 Operations entrance render at 24 fps.
const frameCount = 53;
const framesPerSecond = 24;
const frames = Array.from({ length: frameCount + 1 }, (_, index) => {
  const frame = Math.min(index, frameCount - 1);
  const time = frame / framesPerSecond;
  const progress = frame / (frameCount - 1);
  const scale = 1.01 + 0.26 * progress * progress * (3 - 2 * progress);
  const envelope = Math.sin(Math.PI * progress);
  const x = Math.sin(time * 7.2) * envelope * 2 / 640 * 100;
  // The original renderer measures Y from the bottom of the image.
  const y = -Math.cos(time * 9.1) * envelope * 2 / 480 * 100;
  return { transform: `translate(${x}%, ${y}%) scale(${scale})`, offset: index / frameCount };
});

export function walkToDoor(image, arrive, origin = "50% 55%") {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const movement = motion.matches ? null : image.animate(
    frames.map(frame => ({ ...frame, transformOrigin: origin })),
    { duration: frameCount / framesPerSecond * 1000, fill: "both" },
  );
  let arrived = false;

  function finish() {
    if (arrived) return;
    arrived = true;
    movement?.cancel();
    arrive();
  }

  if (movement) movement.finished.then(finish, () => {});
  else queueMicrotask(finish);
  return finish;
}
