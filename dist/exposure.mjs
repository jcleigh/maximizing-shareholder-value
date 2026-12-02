// These costs land within the same quarter. A cut on its own can still pay.
export const exposures = [
  {
    due: "dispatch", when: ["maintenance-cut", "parts-sold"], cents: -210,
    reason: "Second-day branch outage",
    condition: "if maintenance and the service spares are both cut",
    text: "With neither stocked parts nor overnight service, Omaha misses a second shift and owes clients service credits."
  },
  {
    due: "staffing", when: ["maintenance-cut", "triage-raleigh"], cents: -120,
    reason: "Omaha response credit",
    condition: "if Omaha has no vendor cover and the technician goes to Raleigh",
    text: "Raleigh books its installation. Uncovered Omaha stays down until morning and claims a separate response credit."
  },
  {
    due: "checks", when: ["desk-cut", "shift-cut"], cents: -180,
    reason: "Dispatch backlog credits",
    condition: "if evening callout authority and the relief shift are both cut",
    text: "The lean desk cannot authorize a repair and the lean dock cannot reroute orders. Two rush orders miss their promised dispatch dates."
  },
  {
    due: "client", when: ["checks-cut", "training-cut"], cents: -200,
    reason: "Batch reconciliation",
    condition: "if full dock checks and instructor training are both cut",
    text: "New operators sent amended records without a second check. Apex pays for a rush reconciliation of the affected batches."
  },
  {
    due: "bell", when: ["renewal-announced", "numbers-adjusted"], cents: -185,
    reason: "Forecast repriced",
    condition: "if the company publicizes the renewal and then leads with adjusted earnings",
    text: "Analysts find the earlier renewal correction while checking the adjusted headline. The two releases are worse together than either was alone."
  },
  {
    due: "close", when: ["numbers-adjusted", "guidance-promise"], cents: -165,
    reason: "Margin guidance repriced",
    condition: "if adjusted earnings lead and Apex promises to hold margins",
    text: "On the earnings line, analysts ask whether the margin promise includes recurring reorganization costs. The prepared answer doesn't cover them."
  }
];

export const triage = {
  title: "One technician. Two calls.",
  copy: "Two branches page at the same time. Raleigh can book an installation today. Omaha needs a repair. The contractor has one technician available before close.",
  covered: "Omaha still has vendor coverage for this machine. The vendor can take the call if you send the contractor elsewhere.",
  uncovered: "Omaha's night dispatcher confirms this machine has no vendor cover. Sending the technician elsewhere could put Omaha outside its service agreement.",
  options: [
    { name: "Send the technician to Omaha", cents: -25, flag: "triage-omaha", result: "Omaha gets backup. Raleigh rebooks the install for next week." },
    { name: "Let Raleigh finish the install", cents: 43, flag: "triage-raleigh", result: "Raleigh can record today's install. Omaha stays in the queue." }
  ]
};
