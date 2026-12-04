export function createShiftBoard({ view, getRequirements, onVerified }) {
  const slots = [...view.querySelectorAll("[data-shift-start]")];
  const feedback = view.querySelector("[role=status]");
  const check = view.querySelector("button[type=submit]");
  const selected = new Map();
  let verified = false;

  function update() {
    for (const slot of slots) {
      const placed = selected.get(slot.dataset.crew) === slot.dataset.shiftStart;
      slot.setAttribute("aria-pressed", String(placed));
      slot.disabled = verified;
    }
    check.disabled = verified || selected.size !== 2;
  }

  for (const slot of slots) {
    slot.addEventListener("click", () => {
      selected.set(slot.dataset.crew, slot.dataset.shiftStart);
      feedback.textContent = "";
      update();
    });
  }

  view.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    if (verified || selected.size !== 2) return;
    const requirements = getRequirements();
    if (requirements) {
      feedback.textContent = requirements;
      return;
    }
    if (selected.get("phones") !== "4") {
      feedback.textContent = "The phones need coverage when the rush starts. Check the first hour in the call-volume printout.";
      return;
    }
    if (selected.get("shipping") !== "4") {
      feedback.textContent = "Shipping needs time to reconcile the log before the dispatch pickup. Check the note on the printout.";
      return;
    }
    verified = true;
    feedback.textContent = "Schedule verified. Both crews cover the handoff. The shorter trial is available at the decision terminal.";
    update();
    onVerified();
  });

  return {
    reset() {
      verified = false;
      selected.clear();
      feedback.textContent = "";
      update();
    },
  };
}
