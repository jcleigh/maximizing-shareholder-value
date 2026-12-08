import { shuffleClues } from "./puzzle-clues.mjs";

const cartons = [
  { id: "4171", branch: "Des Moines", manifest: "AX-5618", label: "AX-5618" },
  { id: "4172", branch: "Omaha", manifest: "AX-5726", label: "AX-5276", note: "Handwritten replacement" },
  { id: "4173", branch: "Raleigh", manifest: "AX-5804", label: "AX-5804", reliefHandoff: true },
  { id: "4174", branch: "Lincoln", manifest: "AX-5921", label: "", note: "Serial field torn off" },
];

export function releaseCartons(seed) {
  const labels = shuffleClues(cartons.filter(carton => !carton.reliefHandoff), seed, "release-cartons");
  return cartons.map(carton => {
    if (carton.reliefHandoff) return carton;
    const { manifest, label, note } = labels.shift();
    return { ...carton, manifest, label, note };
  });
}

export function createReleaseChecklist({ form, cartons, getRequirements, onVerified }) {
  const stamps = form.querySelector("fieldset");
  const feedback = form.querySelector("[role=status]");
  const check = form.querySelector("button[type=submit]");
  let lateHandoff = false;

  for (const carton of cartons) {
    const row = document.createElement("div");
    row.className = "release-row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Carton " + carton.id);
    const heading = document.createElement("strong");
    heading.textContent = carton.id;
    row.append(heading);
    for (const action of ["Release", "Hold"]) {
      const label = document.createElement("label");
      label.className = "release-stamp";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "carton-" + carton.id;
      radio.value = action;
      const title = document.createElement("span");
      title.textContent = action;
      label.append(radio, title);
      row.append(label);
    }
    stamps.append(row);
  }

  function allStamped() {
    return stamps.querySelectorAll(":checked").length === cartons.length;
  }

  form.addEventListener("change", () => {
    feedback.textContent = "";
    check.disabled = !allStamped();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (stamps.disabled || !allStamped()) return;
    const requirements = getRequirements();
    if (requirements) {
      feedback.textContent = requirements;
      return;
    }
    const choices = new FormData(form);
    const incorrect = cartons.filter(carton => {
      const canRelease = carton.label === carton.manifest && !(lateHandoff && carton.reliefHandoff);
      return choices.get("carton-" + carton.id) !== (canRelease ? "Release" : "Hold");
    });
    if (incorrect.length) {
      feedback.textContent = "Recheck carton " + incorrect.map(carton => carton.id).join(", ") +
        " against both records. A release needs a matching serial and a signed handoff.";
      return;
    }
    stamps.disabled = true;
    check.disabled = true;
    feedback.textContent = "Checklist verified. The spot-check trial is available at the decision terminal.";
    onVerified();
  });

  return {
    reset({ missingHandoff }) {
      lateHandoff = missingHandoff;
      form.reset();
      stamps.disabled = false;
      check.disabled = true;
      feedback.textContent = "";
    },
  };
}
