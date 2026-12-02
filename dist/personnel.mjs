export const terminationCategories = [
  { id: "reduction", title: "Position eliminated", savings: 48, risk: .21, reserve: 145 },
  { id: "performance", title: "Performance", savings: 61, risk: .55, reserve: 185 },
  { id: "directive", title: "Refusal to follow a directive", savings: 73, risk: .82, reserve: 225 }
];
export const REASON_LIMIT = 160;

export function terminationQuote(room, categoryId) {
  const category = terminationCategories.find(item => item.id === categoryId);
  if (!category) return;
  const prior = room.run.terminations.length;
  const hasFile = room.reviewed.has(1) || room.reviewed.has(2);
  const savings = category.savings;
  const netAfterCoverage = prior === 0 ? (hasFile ? 27 : 10)
    : prior === 1 ? (hasFile ? 10 : -10) : -42 * (prior - 1);
  const risk = category.risk + prior * .07 + (categoryId === "reduction" && !hasFile ? .19 : 0);
  return {
    category, savings, coverage: savings - netAfterCoverage,
    claimRisk: Math.round(100 * Math.min(.96, risk)),
    claimReserve: category.reserve + prior * 35
  };
}

function claimRoll(seed, officeIndex) {
  const mixed = Math.imul(seed ^ Math.imul(officeIndex + 1, 0x9e3779b1), 0x85ebca6b);
  const shuffled = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35);
  return ((shuffled ^ (shuffled >>> 16)) >>> 0) / 0x100000000;
}

export function makeTermination(room, categoryId, reason, officeIndex, bellIndex) {
  const quote = terminationQuote(room, categoryId);
  if (!quote) return;
  const { category, savings, coverage, claimRisk, claimReserve } = quote;
  const name = room.file.sources[0].name;
  const willFile = claimRoll(room.run.personnelSeed, officeIndex) < claimRisk / 100;
  return {
    name, department: room.file.department, category: category.title, reason, savings,
    due: Math.min(officeIndex + 2, bellIndex), status: "pending",
    coverage: { cents: -coverage, reason: "Vacancy coverage", text: name + "’s unfinished work was reassigned. The replacement hours went on this quarter’s books." },
    lawsuit: willFile ? {
      cents: -claimReserve, reason: "Termination lawsuit reserve",
      text: name + " filed a lawsuit challenging the dismissal. Finance set aside a reserve before releasing the quote."
    } : null
  };
}
