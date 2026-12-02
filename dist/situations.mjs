// Each orientation draws one condition from each department group.
const groups = [
  [
    {
      name: "Supplier backorder",
      copy: "The vendor is warning of a parts backlog. An uncovered call in Omaha will cost more. Buyers still want discontinued stock.",
      quotes: { "parts-trimmed": 70 },
      costs: { "Emergency technician callout": -142, "Omaha response credit": -150 }
    },
    {
      name: "Raleigh installation rush",
      copy: "Raleigh has a buyer paying a premium for the spare-parts lot and wants the installation signed today. Omaha's vendor has technicians in town.",
      quotes: { "parts-sold": 44, "triage-raleigh": 15 },
      costs: { "Emergency technician callout": -60, "Omaha response credit": -80 }
    }
  ],
  [
    {
      name: "Rush orders",
      copy: "This week's dock schedule is tight. Overtime is expensive, and a batch of incorrectly entered orders would take longer to reconcile.",
      quotes: { "shift-trial": 18, "checks-trial": 14 },
      costs: { "Overtime to clear order backlog": -130, "Batch reconciliation": -225 }
    },
    {
      name: "Light shipping week",
      copy: "Two large orders moved to next week. The dock has room to absorb overtime and the help desk has capacity to handle some corrections.",
      quotes: { "shift-cut": 20, "training-trial": 14 },
      costs: { "Overtime to clear order backlog": -62, "Shipping error returned by client": -55, "Order corrections and client credits": -55 }
    }
  ],
  [
    {
      name: "Analysts on reconciliation",
      copy: "The analysts on this call want reported costs and contracted revenue. They will compare the release with every correction you sent this quarter.",
      quotes: { "renewal-signed": 38, "numbers-both": 22 },
      costs: { "Forecast repriced": -235, "Margin guidance repriced": -205 }
    },
    {
      name: "Buyers watching growth",
      copy: "The busiest desks are trading on growth headlines. An upbeat release gets more attention, and an unexpected margin question can still turn it around.",
      quotes: { "renewal-announced": 20, "renewal-signed": 10, "numbers-adjusted": 80, "guidance-qualified": 16 },
      costs: { "Forecast repriced": -190, "Margin guidance repriced": -177 }
    }
  ]
];

export const QUARTER_PROFILES = 2 ** groups.length;

export function quarterConditions(profile) {
  return groups.map((group, index) => group[(profile >> index) & 1]);
}

export function pricedOption(run, option) {
  const adjustment = run.conditions.reduce((sum, condition) => sum + (condition.quotes[option.flag] ?? 0), 0);
  return { ...option, cents: option.cents + adjustment };
}

export function pricedCost(run, cost) {
  const conditions = run.conditions.find(condition => Object.hasOwn(condition.costs, cost.reason));
  return conditions ? { ...cost, cents: conditions.costs[cost.reason] } : cost;
}
