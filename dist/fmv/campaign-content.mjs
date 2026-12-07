import { contacts } from "./campaign-state.mjs";

export const departmentClips = {
  training: {
    key: "training",
    exercise: "Practice terminal",
    followup: "Apex Program Services asked for a copy of every practice correction. Look at that session stamp. Those initials aren't mine.",
  },
  client: {
    key: "account-services",
    exercise: "Check the renewal",
    followup: "The client wants a person they can call. If my extension changes, leave my name on the renewal copy so they know who made the promise.",
  },
  numbers: {
    key: "finance",
    exercise: "Reconcile earnings",
    followup: "They budgeted for the next wave before the credit and severance invoices came in. Look at the authorization code on the back of the schedule.",
  },
  bell: {
    key: "boardroom",
    exercise: "Match the session history",
    followup: "The monitor has the board's demonstration. Pull up the session history before the vote. You might recognize who's been making these recommendations.",
  },
};

export const images = {
  maintenance: "facilities",
  inventory: "purchasing",
  dispatch: "service-desk",
  staffing: "personnel",
  checks: "operations",
  ...Object.fromEntries(Object.entries(departmentClips).map(([key, value]) => [key, value.key])),
};

export const archiveVideos = {
  maintenance: "opening",
  inventory: "ken-opening",
  dispatch: "sandra-opening",
  staffing: "rita-opening",
  checks: "luis-opening",
};

export const deskBriefs = {
  first: "File the policies from this morning. One sheet still needs a countersignature.",
  second: "Lynn found the operator ID on the training log. A second extension is down. Check both leads.",
  audit: "The client wants a name. HR has posted another change to the directory. Reconcile the transfer packet before going to Finance.",
  final: "The board votes at the close. Compare the latest transfer with Finance’s reconciliation before you take the file upstairs.",
};

export const nextAssignment = { first: "training", second: "client", audit: "numbers", final: "bell" };
export const nextInvestigation = { training: "second", client: "audit", numbers: "final" };

export function namesFor(items) {
  return items.map(item => contacts[item.id].name);
}

export function departureEvidence(departure) {
  const person = contacts[departure.id];
  return [
    "Transfer " + departure.reference + "  •  Approved under " + departure.authorization,
    person.department + " extension " + person.extension + " is out of service.",
    "Decision on file — " + departure.decision + ".",
    ...(departure.routing ? ["Outgoing page — " + departure.routing + "."] : []),
    "Duty transferred to Apex Program Services — " + departure.learned + ".",
    "Labor estimate — $" + departure.savings + " per week. Severance entry — $" + departure.severance + ".",
  ];
}
