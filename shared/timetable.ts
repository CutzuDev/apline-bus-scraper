type ServiceDay = "weekday" | "saturday" | "sunday";

export type BusSchedule = Partial<Record<ServiceDay, string[]>>;

export interface TimetableCache {
  cachedSchedule?: BusSchedule;
  cachedBusTimes?: string[];
}

const bucharestClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Bucharest",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function getBucharestTime(date = new Date()): { day: ServiceDay; minutes: number } {
  const parts = Object.fromEntries(
    bucharestClock.formatToParts(date).map(({ type, value }) => [type, value])
  );
  const day = parts.weekday === "Sat" ? "saturday" : parts.weekday === "Sun" ? "sunday" : "weekday";

  return { day, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function getBusTimesForDate(cache: TimetableCache, date = new Date()): string[] | undefined {
  const { day } = getBucharestTime(date);
  if (cache.cachedSchedule) return cache.cachedSchedule[day];

  // Earlier versions always scraped the Monday–Friday panel.
  return day === "weekday" ? cache.cachedBusTimes : undefined;
}
