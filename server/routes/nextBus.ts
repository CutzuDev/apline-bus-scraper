import { loadUsers } from "../lib/store";
import { getNextBus } from "../lib/time";
import type { Route, NextBusResponse } from "../lib/types";
import { getBusTimesForDate } from "../../shared/timetable";

export async function handleNextBus(req: Request, url: URL): Promise<Response | null> {
  if (!url.pathname.startsWith("/api/next-bus/") || req.method !== "GET") {
    return null;
  }

  const routeId = url.pathname.split("/api/next-bus/")[1];
  if (!routeId) {
    return Response.json({ message: "ID-ul rutei este obligatoriu" }, { status: 400 });
  }

  // Search across all users for this route
  const data = await loadUsers();
  const now = new Date();
  let found: Route | undefined;
  let times: string[] | undefined;
  let latestTimestamp = -Infinity;

  for (const user of data.users) {
    const route = user.routes.find((r) => r.id === routeId);
    if (!route) continue;
    found ??= route;

    const today = getBusTimesForDate(route, now);
    const timestamp = route.cacheTimestamp ?? 0;
    if (today && timestamp > latestTimestamp) {
      times = today;
      latestTimestamp = timestamp;
    }
  }

  if (!found) {
    return Response.json({ message: "Ruta nu a fost gasita" }, { status: 404 });
  }

  const { next, inMinutes } = getNextBus(times ?? [], now);

  const response: NextBusResponse = {
    next,
    in_minutes: inMinutes,
    station: found.stationName,
    route: found.routeNumber.toUpperCase(),
  };

  return Response.json(response);
}
