import fs from "fs";
import path from "path";
import { v4 as uuid } from "uuid";
import { DBShape } from "./types";
import { hashPassword } from "./auth";

const DATA_DIR = path.join(__dirname, "..", "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

const DEFAULT_ADMIN_USERNAME = "admin";
const DEFAULT_ADMIN_PASSWORD = "admin123";

function emptyDB(): DBShape {
  return {
    users: [],
    events: [],
    criteria: [],
    contestants: [],
    eventJudges: [],
    scores: [],
  };
}

function ensureFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const db = emptyDB();
    seedDefaultAdmin(db);
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  }
}

// Makes sure a fresh install (or an older data file saved before accounts
// existed) always has at least one admin account so nobody gets locked out.
function seedDefaultAdmin(db: DBShape): void {
  if (!db.users) db.users = [];
  const hasAdmin = db.users.some((u) => u.role === "admin");
  if (!hasAdmin) {
    db.users.push({
      id: uuid(),
      username: DEFAULT_ADMIN_USERNAME,
      passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
      fullName: "Administrator",
      role: "admin",
      createdAt: new Date().toISOString(),
    });
  }
}

// Fills in any fields that didn't exist in older versions of the data file
// so upgrading the app never crashes on missing keys.
function migrate(db: Partial<DBShape>): DBShape {
  const migrated: DBShape = {
    users: db.users ?? [],
    events: (db.events ?? []).map((e: any) => ({
      id: e.id,
      name: e.name,
      description: e.description ?? "",
      level: e.level ?? "college",
      date: e.date ?? "",
      schedule: e.schedule ?? "",
      createdAt: e.createdAt ?? new Date().toISOString(),
    })),
    criteria: db.criteria ?? [],
    contestants: db.contestants ?? [],
    eventJudges: db.eventJudges ?? [],
    scores: db.scores ?? [],
  };
  seedDefaultAdmin(migrated);
  return migrated;
}

function readDB(): DBShape {
  ensureFile();
  const raw = fs.readFileSync(DATA_FILE, "utf-8");
  try {
    const parsed = JSON.parse(raw);
    return migrate(parsed);
  } catch {
    const fresh = emptyDB();
    seedDefaultAdmin(fresh);
    return fresh;
  }
}

function writeDB(db: DBShape): void {
  ensureFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
}

// Very small synchronous "transaction" helper so route handlers stay simple.
// Not built for high concurrency, but perfectly fine for a school event
// tabulator running on a laptop / small local server.
export function withDB<T>(fn: (db: DBShape) => T): T {
  const db = readDB();
  const result = fn(db);
  writeDB(db);
  return result;
}

export function getDB(): DBShape {
  return readDB();
}
