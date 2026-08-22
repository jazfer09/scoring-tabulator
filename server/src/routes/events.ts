import { Router } from "express";
import { v4 as uuid } from "uuid";
import { withDB } from "../db";
import { authenticate, requireAdmin } from "../middleware/auth";
import { Level } from "../types";

const router = Router();

const VALID_LEVELS: Level[] = ["elementary", "junior_high", "senior_high", "college"];

function isValidLevel(v: unknown): v is Level {
  return typeof v === "string" && (VALID_LEVELS as string[]).includes(v);
}

// GET /api/events - list all events, judges only see events they're assigned to.
// Optional ?level= filter (elementary | junior_high | senior_high | college).
router.get("/", authenticate, (req, res) => {
  const { level } = req.query;

  const events = withDB((db) => {
    let list = db.events;
    if (req.user!.role === "judge") {
      const myEventIds = new Set(
        db.eventJudges.filter((ej) => ej.userId === req.user!.sub).map((ej) => ej.eventId)
      );
      list = list.filter((e) => myEventIds.has(e.id));
    }
    if (level && isValidLevel(level)) {
      list = list.filter((e) => e.level === level);
    }
    return list;
  });
  res.json(events);
});

// POST /api/events - create event (admin only) { name, description?, level, date, schedule }
router.post("/", authenticate, requireAdmin, (req, res) => {
  const { name, description, level, date, schedule } = req.body ?? {};
  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Event name is required." });
  }
  if (!isValidLevel(level)) {
    return res.status(400).json({
      error: "Level must be one of: elementary, junior_high, senior_high, college.",
    });
  }
  const event = withDB((db) => {
    const item = {
      id: uuid(),
      name: name.trim(),
      description: typeof description === "string" ? description.trim() : "",
      level,
      date: typeof date === "string" ? date.trim() : "",
      schedule: typeof schedule === "string" ? schedule.trim() : "",
      createdAt: new Date().toISOString(),
    };
    db.events.push(item);
    return item;
  });
  res.status(201).json(event);
});

// PUT /api/events/:id - edit event (admin only)
router.put("/:id", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { name, description, level, date, schedule } = req.body ?? {};
  if (level !== undefined && !isValidLevel(level)) {
    return res.status(400).json({
      error: "Level must be one of: elementary, junior_high, senior_high, college.",
    });
  }
  const updated = withDB((db) => {
    const ev = db.events.find((e) => e.id === id);
    if (!ev) return null;
    if (typeof name === "string" && name.trim()) ev.name = name.trim();
    if (typeof description === "string") ev.description = description.trim();
    if (isValidLevel(level)) ev.level = level;
    if (typeof date === "string") ev.date = date.trim();
    if (typeof schedule === "string") ev.schedule = schedule.trim();
    return ev;
  });
  if (!updated) return res.status(404).json({ error: "Event not found." });
  res.json(updated);
});

// DELETE /api/events/:id - delete event and all related data (admin only)
router.delete("/:id", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const found = withDB((db) => {
    const idx = db.events.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    db.events.splice(idx, 1);
    db.criteria = db.criteria.filter((c) => c.eventId !== id);
    db.contestants = db.contestants.filter((c) => c.eventId !== id);
    db.eventJudges = db.eventJudges.filter((ej) => ej.eventId !== id);
    db.scores = db.scores.filter((s) => s.eventId !== id);
    return true;
  });
  if (!found) return res.status(404).json({ error: "Event not found." });
  res.status(204).send();
});

export default router;
