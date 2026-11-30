import { getBucharestTime, getBusTimesForDate } from "../../shared/timetable";
import type { Route } from "./types";

export function routesForDate(routes: Route[], date = new Date()): Route[] {
  return routes.map((route) => ({ ...route, cachedBusTimes: getBusTimesForDate(route, date) }));
}

export function getNextBus(
  busTimes: string[],
  date = new Date()
): { next: string | null; inMinutes: number | null } {
  const { minutes: currentMinutes } = getBucharestTime(date);

  for (const time of busTimes) {
    const [h, m] = time.split(":").map(Number);
    const busMinutes = h * 60 + m;
    if (busMinutes > currentMinutes) {
      return { next: time, inMinutes: busMinutes - currentMinutes };
    }
  }

  return { next: null, inMinutes: null };
}
