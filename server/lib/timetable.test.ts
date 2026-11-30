import { expect, test } from "bun:test";
import { getBucharestTime, getBusTimesForDate } from "../../shared/timetable";
import { parseTimetablePanels } from "./scraper";

test("reads the weekday and combined weekend panels from the 23B timetable", () => {
  const weekday = {
    title: "LUNI-VINERI",
    rows: [
      { hour: "Ora", minutes: ["Minutul"] },
      { hour: "05", minutes: ["25", "45"] },
      { hour: "06", minutes: ["05", "25", "45"] },
    ],
  };
  const weekend = {
    title: "SÂMBÃTÃ - DUMINICÃ",
    rows: [
      { hour: "05", minutes: [] },
      { hour: "06", minutes: ["45"] },
      { hour: "07", minutes: ["15", "45"] },
    ],
  };
  const expected = {
    weekday: ["05:25", "05:45", "06:05", "06:25", "06:45"],
    saturday: ["06:45", "07:15", "07:45"],
    sunday: ["06:45", "07:15", "07:45"],
  };

  expect(parseTimetablePanels([weekday, weekend])).toEqual(expected);
  expect(parseTimetablePanels([weekend, weekday])).toEqual(expected);
});

test("keeps separate days and distinguishes empty and missing schedules", () => {
  const saturday = { title: "SÂMBĂTĂ", rows: [{ hour: "08", minutes: ["50"] }] };
  const sunday = { title: "DUMINICĂ", rows: [{ hour: "08", minutes: [] }] };
  const saturdayOnly = { cachedSchedule: parseTimetablePanels([saturday]) };
  const bothDays = { cachedSchedule: parseTimetablePanels([sunday, saturday]) };
  const saturdayDate = new Date("2026-11-27T22:00:00Z");
  const sundayDate = new Date("2026-11-28T22:00:00Z");

  expect(getBusTimesForDate(bothDays, saturdayDate)).toEqual(["08:50"]);
  expect(getBusTimesForDate(bothDays, sundayDate)).toEqual([]);
  expect(getBusTimesForDate(saturdayOnly, sundayDate)).toBeUndefined();
});

test("uses a single everyday timetable and ignores blank panels", () => {
  const blankPanel = { title: "", rows: [] };
  const schedule = parseTimetablePanels([
    { title: "LUNI-DUMINICA", rows: [{ hour: "08", minutes: ["00"] }] },
    blankPanel,
    blankPanel,
  ]);

  expect(schedule).toEqual({ weekday: ["08:00"], saturday: ["08:00"], sunday: ["08:00"] });
});

test("rejects a page without valid timetable rows", () => {
  expect(() => parseTimetablePanels([
    { title: "LUNI-VINERI", rows: [{ hour: "Ora", minutes: ["Minutul"] }] },
  ])).toThrow();
});

test("switches the cached timetable at each Bucharest midnight", () => {
  const cachedSchedule = { weekday: ["05:25"], saturday: ["06:45"], sunday: ["07:15"] };
  const legacyCache = { cachedBusTimes: cachedSchedule.weekday };

  for (const [utc, day, minutes] of [
    ["2026-11-27T21:59:00Z", "weekday", 1439],
    ["2026-11-27T22:00:00Z", "saturday", 0],
    ["2026-11-28T22:00:00Z", "sunday", 0],
    ["2026-11-29T22:00:00Z", "weekday", 0],
    ["2026-07-03T21:00:00Z", "saturday", 0],
  ] as const) {
    const date = new Date(utc);
    expect(getBucharestTime(date)).toEqual({ day, minutes });
    expect(getBusTimesForDate({ cachedSchedule }, date)).toEqual(cachedSchedule[day]);
    expect(getBusTimesForDate(legacyCache, date)).toEqual(
      day === "weekday" ? legacyCache.cachedBusTimes : undefined,
    );
  }
});
