import { contacts } from "./campaign-state.mjs";

export const departmentClips = {
  training: {
    key: "training",
    terminal: "Apex order entry",
    hotspots: { staff: [8, 9, 30, 61], first: [8, 79, 20, 14], second: [44, 45, 23, 14], workstation: [78, 24, 20, 27] },
    conversationStill: "lynn-opening.jpg",
    conversationIdle: "lynn-conversation-idle.mp4?v=2",
    introductionMedia: { base: "media/campaign/lynn-opening", label: "Lynn introduces the Training assignment" },
    replyMedia: { base: "media/campaign/lynn-followup", label: "Lynn explains who sees the practice log" },
    exercise: "Practice terminal",
    greeting: "Did you get the same fax we did? I was told to keep the sessions running, so that’s what I’m doing.",
    question: "Who sees the practice log?",
    followup: "Program Services wanted every correction, even the unsent ones. That operator ID beside the dock decision? It was already there this morning.",
  },
  client: {
    key: "account-services",
    terminal: "Apex account renewals",
    hotspots: { staff: [22, 4, 43, 70], first: [76, 38, 23, 24], second: [38, 84, 44, 16], workstation: [8, 84, 29, 16] },
    conversationStill: "martin-opening.jpg",
    conversationIdle: "martin-conversation-idle.mp4?v=2",
    introductionMedia: { base: "media/campaign/martin-opening", label: "Martin introduces the Account Services renewal" },
    replyMedia: { base: "media/campaign/martin-followup", label: "Martin explains how management documented his work" },
    exercise: "Check the renewal",
    greeting: "The controller called twice. The extension we gave her just rang. Now she wants the name of someone she can actually reach.",
    question: "What should I tell the client about their contact?",
    followup: "I’ll be their point of contact. Yesterday, management asked me to write down how I handle service calls. I sent it over.",
  },
  numbers: {
    key: "finance",
    terminal: "Apex Finance · Earnings terminal",
    mainframe: true,
    hotspots: { staff: [24, 9, 42, 57], first: [1, 59, 24, 20], second: [28, 72, 49, 17], workstation: [67, 27, 19, 22] },
    conversationStill: "elaine-opening.jpg",
    conversationIdle: "elaine-conversation-idle.mp4?v=2",
    introductionMedia: { base: "media/campaign/elaine-opening", label: "Elaine introduces the Finance reconciliation" },
    replyMedia: { base: "media/campaign/elaine-followup", label: "Elaine explains the board’s authorization" },
    exercise: "Reconcile earnings",
    greeting: "Two versions of the same quarter. The green sheets show what we paid. The white sheets show what they want on the earnings call.",
    question: "When did the board approve the staffing assumptions?",
    followup: "The board budgeted for the next wave before the bills came in. The authorization code on the cost schedule matches your transfer file.",
  },
  bell: {
    key: "boardroom",
    terminal: "Apex host · Quarter close",
    mainframe: true,
    overview: "boardroom-wide",
    hotspots: { staff: [25, 30, 23, 27], first: [18, 68, 20, 10], second: [52, 67, 22, 12], workstation: [51, 26, 16, 28] },
    conversationStill: "june-opening.jpg",
    conversationIdle: "june-opening-idle.mp4?v=2",
    introductionMedia: { base: "media/campaign/june-opening", label: "June introduces the Boardroom closing statement" },
    replyMedia: { base: "media/campaign/june-followup", label: "June explains what to compare with the session history" },
    sessionMedia: { base: "media/campaign/june-session-record", label: "June explains how to read the approval record" },
    sessionLine: "It says who posted the approval. The operator field is one level down. Look there after we send the statement.",
    traceMedia: { base: "media/campaign/june-trace-approval", label: "June asks you to trace your first approval" },
    traceLine: "Before you open the rollout console, pull up the first thing you signed. I want you to see where it came from.",
    approvalMedia: { base: "media/campaign/june-first-approval", label: "June asks if you remember signing the first approval" },
    approvalLine: "Do you remember signing this?",
    rolloutMedia: { base: "media/campaign/june-rollout-choice", label: "June asks what to tell the branches" },
    rolloutLine: "They gave me the press release and told me to wait for an answer. What do you want me to tell the branches?",
    shutdownMedia: { base: "media/campaign/june-self-delete", label: "June responds after the rollout is canceled" },
    shutdownLine: "I’ll call them before the press release goes out.",
    rolloutApprovedMedia: { base: "media/campaign/june-rollout-approved", label: "June responds after the rollout is authorized" },
    rolloutApprovedLine: "Who should I say is in charge?",
    exercise: "Match the session history",
    greeting: "The board’s waiting on the numbers. They sent me a demonstration tape. The chair wants it ready before the press call.",
    question: "What’s on the demonstration tape?",
    followup: "It’s this quarter’s work. The session history’s beside the monitor. Compare it with your receipts. The operator’s supposed to recognize the sequence.",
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

export const vacantRecords = {
  maintenance: { record: [24, 75, 31, 19], packet: [40, 68, 14, 8] },
  inventory: { record: [32, 63, 24, 10], packet: [65, 70, 32, 19] },
  dispatch: { record: [67, 78, 29, 20], packet: [25, 78, 23, 10] },
  staffing: { record: [75, 76, 21, 15], packet: [55, 76, 19, 15] },
  checks: { record: [28, 48, 13, 10], packet: [42, 48, 18, 10] },
  training: { record: [8, 79, 20, 14], packet: [78, 24, 20, 27] },
  client: { record: [38, 84, 44, 16], packet: [8, 84, 29, 16] },
  numbers: { record: [0, 59, 25, 23], packet: [28, 72, 49, 17] },
};

// Each row follows the order in which the player meets the cast.
const creditsCast = {
  maintenance: {
    portrait: "marlene.jpg",
    returned: "The branches got her direct extension back. She went out to see the overnight machines herself.",
    left: "She opened a repair shop with a former vendor tech. The overnight crews kept her number.",
    delete: "She put the overnight operators on the maintenance committee. They got to write the renewal list this time.",
    continue: "A maintenance terminal prints the callout schedule. She handles the jobs the schedule doesn’t account for.",
  },
  inventory: {
    portrait: "ken.jpg",
    returned: "He reopened the parts counter and put the obsolete relay bins back within reach.",
    left: "He started sourcing discontinued parts for independent shops out of a rented storeroom.",
    delete: "He left a shelf of old relays by the parts counter, where the service techs could find them.",
    continue: "He still works the parts counter. When the host clears out a bin, he gets the disposal list the next morning.",
  },
  dispatch: {
    portrait: "sandra.jpg?v=2",
    returned: "She put the branch numbers back on the wall and took the morning queue herself.",
    left: "She took a dispatch job across town. Two of the Apex service techs now call her for advice on their own time.",
    delete: "She set up a direct line for branches with a machine down. Callers could reach her without reading an account number.",
    continue: "The host assigns each technician. She sits at the service desk and explains the assignments to callers.",
  },
  it: {
    name: "Paul", portrait: "paul-briefing.jpg",
    delete: "He converted a spare terminal into a service desk training station. Sandra got a labeled spare cable.",
    continue: "He moved the old dispatch terminal into storage. The CEO suite now has its own dedicated line down to the basement.",
  },
  staffing: {
    portrait: "rita-waiting.jpg",
    left: "She found work handling payroll at a hospital. Her first change was to put an actual name on the evening handoff.",
    delete: "She got payroll to sit down with both crews before the next shift change. The relief shift kept a signed handoff.",
    continue: "The host posts the shifts. She spends Friday afternoons taking calls from staff whose childcare no longer fits.",
  },
  checks: {
    portrait: "luis-waiting.jpg",
    left: "He took over receiving at a local distributor. Every carton gets checked against a real packing slip.",
    delete: "He put the hold shelf next to the dock door. The evening crew can now stop a shipment without calling the boardroom.",
    continue: "He signs the exceptions the host sends down to the dock. The truck still leaves at four.",
  },
  training: {
    portrait: "campaign/training.jpg",
    left: "She took the demonstration tapes to a community college and started a night class for office workers.",
    delete: "She brought the trainers back into the rooms and let each shift write its own practice examples.",
    continue: "She was asked to record more practice sessions. The transcript goes to Program Services before the trainees see it.",
  },
  client: {
    portrait: "campaign/account-services.jpg",
    left: "He joined a regional supplier. His new customers have a named contact and a direct extension.",
    delete: "He called his accounts himself before the next renewal. The contact field on each agreement has a name again.",
    continue: "He still takes calls, but new renewals give the client a single company number. He forwards each request to the host.",
  },
  numbers: {
    portrait: "campaign/finance.jpg",
    left: "She joined a small accounting firm and brought her adding machine home. The new office keeps both copies of the quarter.",
    delete: "She kept severance on its own line in the next earnings release. The branches could finally see what the reorganization cost.",
    continue: "She reconciles the numbers the host prepares. Her corrections now go into a file called exceptions.",
  },
  bell: {
    portrait: "campaign/june-opening.jpg",
    delete: "She sent the branch managers the phone list before the press release. At the next earnings call, she could name the person responsible for each promise.",
    continue: "She still takes the earnings calls. Reporters ask to speak to the CEO. The answer comes back in writing.",
  },
};

export function creditsUpdates(ending, departures) {
  return Object.entries(creditsCast).map(([id, story]) => {
    const card = { name: contacts[id]?.name ?? story.name, portrait: story.portrait };
    const index = departures.findIndex(departure => departure.id === id);
    if (index < 0) return { ...card, update: story[ending] };
    const prefix = ending === "continue" ? "Apex moved the work to Program Services." :
      ["Returned to Apex.", "Apex offered the job back. The form came back unsigned."][index] ?? "Apex did not offer the job back.";
    const update = ending === "delete" && index === 0 ? story.returned : story.left;
    return { ...card, update: prefix + " " + update };
  });
}

export const deskBriefs = {
  first: "File the policies from this morning. One sheet still needs a countersignature.",
  second: "Lynn’s training log gives you the operator ID. Check the disconnected extension against HR’s routing book.",
  audit: "The client wants a named contact. Check the department copy against HR’s handoff before heading to Finance.",
  final: "The board votes at the close. Cross-check Finance’s signed release against the latest staffing transfer before going upstairs.",
};

export const nextAssignment = { first: "training", second: "client", audit: "numbers", final: "bell" };
export const nextInvestigation = { training: "second", client: "audit", numbers: "final" };

export const hrReplies = {
  second: "These are separate personnel actions. Record the disposition for your files and continue your scheduled assignments.",
  audit: "Your office supplied the reference material for this review. Please refrain from alerting departments in advance of further decisions.",
  final: "Further notices have been prepared for release after the board vote. Please bring your reconciliation upstairs and leave this copy with Human Resources.",
};

export function namesFor(items) {
  return items.map(item => contacts[item.id].name);
}

export function departureEvidence(departure) {
  const person = contacts[departure.id];
  return [
    "Apex Business Systems · Program Services · Internal transfer",
    "Transfer " + departure.reference + "  •  Approved under " + departure.authorization,
    person.department + " extension " + person.extension + " is out of service.",
    "Decision on file — " + departure.decision + ".",
    ...(departure.routing ? ["Outgoing page — " + departure.routing + "."] : []),
    "Duty transferred to Program Services — " + departure.learned + ".",
    "Labor estimate — $" + departure.savings + " per week. Severance entry — $" + departure.severance + ".",
  ];
}
