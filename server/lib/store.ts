import { readFile, writeFile, mkdir, rename, rm } from "fs/promises";
import { randomUUID } from "crypto";
import { join } from "path";
import type { UsersFile, User, LogEntry } from "./types";

const DATA_DIR = join(import.meta.dir, "../../data");
const USERS_FILE = join(DATA_DIR, "users.json");
const LOGS_DIR = join(DATA_DIR, "logs");

export async function ensureDataDir(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(LOGS_DIR, { recursive: true });
}

async function readJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const data = await readFile(path, "utf-8");
    return JSON.parse(data);
  } catch {
    return fallback;
  }
}

async function writeJson(path: string, data: unknown): Promise<void> {
  const temporaryPath = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryPath, JSON.stringify(data, null, 2));
    await rename(temporaryPath, path);
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw error;
  }
}

let pendingWrite: Promise<unknown> = Promise.resolve();

function serializeWrite<T>(write: () => Promise<T>): Promise<T> {
  const result = pendingWrite.then(write);
  pendingWrite = result.catch(() => {});
  return result;
}

// --- Users ---

export async function loadUsers(): Promise<UsersFile> {
  return readJson<UsersFile>(USERS_FILE, { users: [] });
}

export async function getUserNames(): Promise<string[]> {
  const data = await loadUsers();
  return data.users.map((u) => u.name);
}

export async function getUser(name: string): Promise<User | undefined> {
  const data = await loadUsers();
  return data.users.find((u) => u.name === name);
}

export function createUser(name: string): Promise<void> {
  return serializeWrite(async () => {
    const data = await loadUsers();
    if (data.users.some((user) => user.name === name)) return;

    data.users.push({ name, routes: [] });
    await writeJson(USERS_FILE, data);
  });
}

export function updateUser(name: string, update: (user: User) => boolean): Promise<"updated" | "unchanged" | "missing"> {
  return serializeWrite(async () => {
    const data = await loadUsers();
    const user = data.users.find((entry) => entry.name === name);
    if (!user) return "missing";
    if (!update(user)) return "unchanged";

    await writeJson(USERS_FILE, data);
    return "updated";
  });
}

// --- Logs ---

function logPath(routeId: string): string {
  return join(LOGS_DIR, `${routeId}.json`);
}

export async function loadLog(routeId: string): Promise<LogEntry[]> {
  return readJson<LogEntry[]>(logPath(routeId), []);
}

export function appendLog(
  routeId: string,
  entry: LogEntry
): Promise<void> {
  return serializeWrite(async () => {
    const entries = await loadLog(routeId);
    entries.push(entry);
    await writeJson(logPath(routeId), entries);
  });
}
