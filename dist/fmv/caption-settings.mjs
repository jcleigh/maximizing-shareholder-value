const storageKey = "apex-fmv-captions";
const listeners = new Set();
let enabled = false;

try {
  enabled = localStorage.getItem(storageKey) === "on";
} catch {
  // The setting still works for the current page if storage is unavailable.
}

function update(enabledNow) {
  enabled = enabledNow;
  for (const listener of listeners) listener();
}

export function bindCaptions(button, getTracks, render) {
  const apply = () => {
    button.setAttribute("aria-pressed", String(enabled));
    for (const track of getTracks()) track.mode = enabled ? "hidden" : "disabled";
    render();
  };
  listeners.add(apply);
  apply();

  button.addEventListener("click", () => {
    update(!enabled);
    try {
      localStorage.setItem(storageKey, enabled ? "on" : "off");
    } catch {
      // Keep the in-page preference when storage is unavailable.
    }
  });
}

window.addEventListener("storage", event => {
  if (event.key === storageKey || event.key === null) update(event.newValue === "on");
});
