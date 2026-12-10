import { loadSave, saveSlots } from "./campaign-state.mjs?v=5";

const dates = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function slotResumeQuery(slot, playtest, save) {
  const query = new URLSearchParams({ resume: String(slot) });
  if (playtest) query.set("playtest", "1");
  if (save?.slotDetails?.staticMode) query.set("presentation", "static");
  return "?" + query;
}

export function captureSaveThumbnail(stage, location, roomImage) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const sources = [...stage.querySelectorAll("img, video")].reverse().filter(source =>
    source.getClientRects().length && Number(getComputedStyle(source).opacity) >= 0.5);
  if (roomImage && !sources.includes(roomImage)) sources.push(roomImage);
  for (const source of sources) {
    const width = source.videoWidth ?? source.naturalWidth;
    const height = source.videoHeight ?? source.naturalHeight;
    if (!width || !height ||
        (source instanceof HTMLVideoElement && source.readyState < 2)) continue;
    const scale = Math.max(canvas.width / width, canvas.height / height);
    try {
      context.drawImage(source, (canvas.width - width * scale) / 2,
        (canvas.height - height * scale) / 2, width * scale, height * scale);
      return canvas.toDataURL("image/jpeg", 0.72);
    } catch {
      // If a frame is unavailable, try another visible image before using the title.
      canvas.width = 256;
    }
  }
  context.fillStyle = "#101b14";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#c9f5d0";
  context.font = "20px monospace";
  context.textAlign = "center";
  context.fillText(location, 128, 102, 225);
  return canvas.toDataURL("image/jpeg", 0.72);
}

export function createSaveSlotPicker() {
  const dialog = element("dialog", null, "save-slot-dialog");
  dialog.setAttribute("aria-labelledby", "save-slot-title");
  dialog.innerHTML = `
    <header class="save-slot-header">
      <h2 id="save-slot-title"></h2>
      <form method="dialog"><button type="submit" autofocus>Close</button></form>
    </header>
    <div class="save-slot-grid"></div>
    <section class="save-slot-confirm" aria-labelledby="save-slot-question" hidden>
      <h3 id="save-slot-question"></h3>
      <button type="button" data-overwrite>Overwrite</button>
      <button type="button" data-cancel>Cancel</button>
    </section>
    <p class="save-slot-feedback" role="status"></p>
  `;
  document.body.append(dialog);
  const title = dialog.querySelector("h2");
  const grid = dialog.querySelector(".save-slot-grid");
  const confirm = dialog.querySelector(".save-slot-confirm");
  const overwrite = confirm.querySelector("[data-overwrite]");
  const cancel = confirm.querySelector("[data-cancel]");
  const feedback = dialog.querySelector(".save-slot-feedback");
  let pending;
  let opener;

  function resetConfirmation() {
    confirm.hidden = true;
    grid.inert = false;
    pending = undefined;
  }

  cancel.addEventListener("click", () => {
    const previous = pending?.button;
    resetConfirmation();
    previous?.focus();
  });
  overwrite.addEventListener("click", () => {
    const choice = pending;
    resetConfirmation();
    choice?.apply();
  });
  dialog.addEventListener("close", () => {
    resetConfirmation();
    opener?.focus({ preventScroll: true });
  });

  return {
    open({ mode, playtest, onSelect, returnFocus = document.activeElement }) {
      resetConfirmation();
      opener = returnFocus;
      title.textContent = (mode === "save" ? "Save game" : "Load game") + (playtest ? " · Playtest" : "");
      feedback.textContent = "";
      grid.replaceChildren(...saveSlots.map(slot => {
        const save = loadSave({ playtest, slot });
        const details = save?.slotDetails;
        const action = element("button", null, "save-slot");
        action.type = "button";
        action.disabled = mode === "load" && !save;
        const picture = element("span", null, "save-slot-picture");
        if (details?.thumbnail?.startsWith?.("data:image/jpeg;base64,")) {
          const image = element("img");
          image.alt = "";
          image.src = details.thumbnail;
          picture.append(image);
        }
        const label = element("strong", "Slot " + slot);
        const location = element("span", details?.location || (save ? "Earlier save" : "Empty slot"));
        action.append(picture, label, location);
        if (save) {
          const date = new Date(details?.savedAt);
          const time = element("time", Number.isFinite(date.getTime()) ? dates.format(date) : "Date unavailable");
          if (Number.isFinite(date.getTime())) time.dateTime = date.toISOString();
          action.append(time);
        }
        function apply() {
          if (onSelect(slot, loadSave({ playtest, slot })) !== false) {
            dialog.close();
          } else {
            feedback.textContent = mode === "save"
              ? "Could not save. This browser may be out of storage."
              : "This slot is no longer available.";
            action.focus();
          }
        }
        action.addEventListener("click", () => {
          feedback.textContent = "";
          if (mode === "save" && loadSave({ playtest, slot })) {
            pending = { button: action, apply };
            confirm.querySelector("h3").textContent = "Overwrite slot " + slot + "?";
            confirm.hidden = false;
            grid.inert = true;
            cancel.focus();
          } else {
            apply();
          }
        });
        return action;
      }));
      dialog.showModal();
    },
  };
}
