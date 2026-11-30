/// <reference lib="dom" />

import {
  Options as ChromeOptions,
  ServiceBuilder,
} from "selenium-webdriver/chrome";
import { Builder, Browser, By } from "selenium-webdriver";
import type { StationData, LineMetadata } from "./types";
import type { BusSchedule } from "../../shared/timetable";

const CHROMEDRIVER_PATH =
  process.env.CHROMEDRIVER_PATH || "/usr/bin/chromedriver";

function buildChromeOptions(): ChromeOptions {
  const options = new ChromeOptions();
  options.addArguments(
    "--headless",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    "--disable-extensions",
    "--disable-background-networking",
    "--disable-default-apps",
    "--disable-sync",
    "--disable-logging",
    "--disable-permissions-api",
    "--disable-notifications",
    "--disable-infobars",
    "--disable-translate",
    "--mute-audio",
    "--no-first-run",
    "--window-size=1280,720"
  );
  return options;
}

function buildDriver(options: ChromeOptions) {
  const service = new ServiceBuilder(CHROMEDRIVER_PATH);
  return new Builder()
    .forBrowser(Browser.CHROME)
    .setChromeOptions(options)
    .setChromeService(service)
    .build();
}

export async function scrapeLineMetadata(
  masterUrl: string
): Promise<LineMetadata> {
  const driver = await buildDriver(buildChromeOptions());

  try {
    await driver.get(masterUrl);

    // Get line name from frame 2 (MainFrame)
    await driver.switchTo().frame(2);
    const linie = await driver
      .findElement(By.id("linia_web"))
      .findElement(By.tagName("b"))
      .getText();

    // Switch back to main content then to frame 1 for station list
    await driver.switchTo().defaultContent();
    await driver.switchTo().frame(1);

    // Get all station elements
    const stationElements = await driver.findElements(
      By.css(".list_sus_active, .list_statie, .list_jos")
    );

    const stations: StationData[] = [];

    for (const station of stationElements) {
      const boldElement = await station.findElement(By.tagName("b"));
      const stationName = await boldElement.getText();

      const linkElement = await station.findElement(By.tagName("a"));
      const href = await linkElement.getAttribute("href");

      const stationLinkName = stationName
        .toLowerCase()
        .replace(/\./g, "")
        .replace(/\s+/g, "-");

      stations.push({ route: stationLinkName, name: stationName, link: href });
    }

    return { lineName: linie, stations };
  } finally {
    await driver.quit();
  }
}

interface TimetablePanel {
  title: string;
  rows: { hour: string; minutes: string[] }[];
}

function readTimetablePanels(): TimetablePanel[] {
  // RATBV repeats the same ID for every timetable on the stop page.
  return Array.from(document.querySelectorAll('[id="tabel2"]'), (table) => ({
    title: table.querySelector('[id="web_class_title"]')?.textContent?.trim() ?? "",
    rows: Array.from(table.querySelectorAll('[id="web_class_hours"]'), (cell) => {
      const minutes = cell.nextElementSibling;
      return {
        hour: cell.textContent?.trim() ?? "",
        minutes: minutes?.id === "web_class_minutes"
          ? Array.from(minutes.querySelectorAll('[id="web_min"]'), (minute) => minute.textContent?.trim() ?? "")
          : [],
      };
    }),
  }));
}

const daysByTitle = new Map<string, (keyof BusSchedule)[]>([
  ["LUNIVINERI", ["weekday"]],
  ["SAMBATADUMINICA", ["saturday", "sunday"]],
  ["SAMBATA", ["saturday"]],
  ["DUMINICA", ["sunday"]],
  ["LUNIDUMINICA", ["weekday", "saturday", "sunday"]],
]);

export function parseTimetablePanels(panels: TimetablePanel[]): BusSchedule {
  const schedule: BusSchedule = {};

  for (const { title, rows } of panels) {
    const normalized = title.normalize("NFD").toUpperCase().replace(/[^A-Z]/g, "");
    const days = daysByTitle.get(normalized);
    if (!days) continue;

    const hourRows = rows.filter(({ hour }) => /^(?:[01]?\d|2[0-3])$/.test(hour));
    if (hourRows.length === 0) continue;

    const times = hourRows.flatMap(({ hour, minutes }) => minutes
      .filter((minute) => /^[0-5]?\d$/.test(minute))
      .map((minute) => `${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`)
    ).sort();

    for (const day of days) schedule[day] = times;
  }

  if (Object.keys(schedule).length === 0) {
    throw new Error("Nu a fost gasit niciun orar RATBV in pagina statiei");
  }

  return schedule;
}

export async function scrapeBusTimes(url: string): Promise<BusSchedule> {
  const driver = await buildDriver(buildChromeOptions());

  try {
    await driver.get(url);
    const panels = await driver.executeScript<TimetablePanel[]>(readTimetablePanels);
    return parseTimetablePanels(panels);
  } finally {
    await driver.quit();
  }
}
