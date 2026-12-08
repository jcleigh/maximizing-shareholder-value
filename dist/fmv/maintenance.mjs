export const assets = [
  ["APX-101", "Omaha", "Receiving printer"],
  ["APX-102", "Albany", "Office copier"],
  ["APX-103", "Dayton", "Billing printer"],
  ["APX-104", "Phoenix", "Records copier"],
  ["APX-105", "Omaha", "Dispatch printer"],
  ["APX-106", "Madison", "Front desk printer"],
  ["APX-107", "Tucson", "Shipping printer"],
  ["APX-108", "Dayton", "Service printer"],
  ["APX-109", "Tulsa", "Claims copier"],
  ["APX-110", "Raleigh", "Parts printer"],
  ["APX-111", "Cleveland", "Front desk copier"],
  ["APX-112", "Omaha", "Work order printer"],
  ["APX-113", "Memphis", "Office printer"],
  ["APX-114", "Des Moines", "Dispatch printer"],
  ["APX-115", "Dayton", "Dispatch printer"],
  ["APX-116", "Boise", "Office copier"],
  ["APX-117", "Akron", "Records printer"],
  ["APX-118", "Fresno", "Office copier"],
  ["APX-119", "Reno", "Shipping printer"],
  ["APX-120", "Toledo", "Accounts copier"],
];

export const callLog = [
  ["04/03", "Omaha", "Work order printer", "Overnight", 2],
  ["04/09", "Albany", "Office copier", "Day", 1],
  ["04/21", "Dayton", "Dispatch printer", "Overnight", 1],
  ["05/02", "Omaha", "Receiving printer", "Overnight", 1],
  ["05/08", "Tulsa", "Claims copier", "Day", 1],
  ["05/19", "Dayton", "Service printer", "Overnight", 2],
  ["06/03", "Omaha", "Dispatch printer", "Overnight", 1],
  ["06/13", "Reno", "Shipping printer", "Day", 1],
  ["06/25", "Dayton", "Billing printer", "Overnight", 1],
];

function overnightTags(schedule) {
  return new Set(schedule.filter(([, branch, machine]) =>
    callLog.some(([, site, device, shift]) => branch === site && machine === device && shift === "Overnight")
  ).map(([tag]) => tag));
}

export const coverageCount = overnightTags(assets).size;

export function matchesCoverage(tags, schedule = assets) {
  const overnight = overnightTags(schedule);
  return tags.size === overnight.size && [...tags].every(tag => overnight.has(tag));
}
