export const offeredModels = [
  ["LP-12", "Ribbon cartridge"],
  ["MX-80", "Fuser kit"],
  ["TX-35", "Tray guide"],
];

export const inventoryLots = [
  ["A-14", "CR-200", "Service relay", "2 days"],
  ["B-03", "LP-12", "Ribbon cartridge", "26 months"],
  ["C-18", "RP-40", "Pickup roller", "6 days"],
  ["D-04", "TX-35", "Tray guide", "19 months"],
  ["E-07", "MX-80", "Fuser kit", "23 months"],
  ["F-16", "FS-9", "Feed sensor", "4 days"],
];

const offeredCodes = new Set(offeredModels.map(([code]) => code));
export function matchesSaleLots(bins, lots = inventoryLots) {
  const discontinuedBins = new Set(lots.filter(([, code]) => offeredCodes.has(code)).map(([bin]) => bin));
  return bins.size === discontinuedBins.size && [...bins].every(bin => discontinuedBins.has(bin));
}
