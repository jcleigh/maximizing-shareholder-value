export function shuffleClues(items, seed, key) {
  const shuffled = [...items];
  if (seed === undefined) return shuffled;
  let state = seed ^ 0x811c9dc5;
  for (const char of key) state = Math.imul(state ^ char.charCodeAt(0), 0x01000193);
  for (let index = shuffled.length - 1; index > 0; index--) {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    const other = Math.floor((state >>> 0) / 0x100000000 * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

export function reassignTags(rows, seed, key) {
  const tags = shuffleClues(rows.map(([tag]) => tag), seed, key);
  return rows.map(([, ...details], index) => [tags[index], ...details])
    .sort(([left], [right]) => left.localeCompare(right));
}

export const dispatchCircuit = "D-12";

export function itPortChart(seed) {
  const ports = ["A1", "A2", "A3", "B1", "B2", "B3"];
  const circuits = shuffleClues(["D-08", "D-05", "D-14", "D-20", "D-17", dispatchCircuit], seed, "it-ports");
  return ports.map((port, index) => [port, circuits[index]]);
}

export function reliefSchedule(seed) {
  const [start] = shuffleClues([4, 5, 6], seed, "relief-start");
  const busy = [[24, 9], [18, 16]];
  const quiet = [[5, 2], [3, 1]];
  const rows = Array.from({ length: 4 }, (_, index) => {
    const hour = index + 4;
    return [hour, ...(hour >= start && hour < start + 2 ? busy.shift() : quiet.shift())];
  });
  return { start, rows };
}

const practiceOrders = [
  { order: 4816, original: 8, revised: 6, branch: "Raleigh", code: "RL" },
  { order: 4732, original: 5, revised: 9, branch: "Omaha", code: "OH" },
  { order: 4927, original: 12, revised: 10, branch: "Raleigh", code: "RL" },
  { order: 4853, original: 9, revised: 4, branch: "Omaha", code: "OH" },
];

export function practiceOrder(seed) {
  return shuffleClues(practiceOrders, seed, "practice-order")[0];
}
