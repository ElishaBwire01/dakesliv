// Research report §5.1 — area-day schedule
// Maps day-of-week to the zones served that day.
// Zone names match the `zones` table seeded by dakesliv-api.

export const AREA_DAYS: Record<string, string[]> = {
  Monday:    ["Zone 0"],
  Tuesday:   ["Zone 1"],
  Wednesday: ["Zone 2a"],
  Thursday:  ["Zone 0", "Zone 2b"],
  Friday:    ["Zone 1"],
  Saturday:  ["Zone 0", "Zone 1", "Zone 2a"],
  Sunday:    ["Zone 3"],
};

export function zonesForDay(date: Date): string[] {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return AREA_DAYS[days[date.getDay()]] ?? [];
}

export function isZoneServedOn(zoneName: string, date: Date): boolean {
  return zonesForDay(date).includes(zoneName);
}