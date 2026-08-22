import { Router } from "express";
import { v4 as uuid } from "uuid";
import { withDB } from "../db";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

function canView(req: any, eventId: string, db: any): boolean {
  if (req.user.role === "admin") return true;
  return db.eventJudges.some((ej: any) => ej.eventId === eventId && ej.userId === req.user.sub);
}

// GET /api/events/:eventId/contestants
router.get("/:eventId/contestants", authenticate, (req, res) => {
  const { eventId } = req.params;
  const result = withDB((db) => {
    if (!canView(req, eventId, db)) return { forbidden: true } as const;
    return { list: db.contestants.filter((c) => c.eventId === eventId) } as const;
  });
  if ("forbidden" in result) return res.status(403).json({ error: "Wala kang access sa event na ito." });
  res.json(result.list);
});

// POST /api/events/:eventId/contestants { name, number? } (admin only)
router.post("/:eventId/contestants", authenticate, requireAdmin, (req, res) => {
  const { eventId } = req.params;
  const { name, number } = req.body ?? {};
  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Contestant name is required." });
  }
  const result = withDB((db) => {
    const ev = db.events.find((e) => e.id === eventId);
    if (!ev) return null;
    const item = {
      id: uuid(),
      eventId,
      name: name.trim(),
      number: typeof number === "string" ? number.trim() : "",
    };
    db.contestants.push(item);
    return item;
  });
  if (!result) return res.status(404).json({ error: "Event not found." });
  res.status(201).json(result);
});

// PUT /api/contestants/:id (admin only)
router.put("/contestants/:id", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { name, number } = req.body ?? {};
  const updated = withDB((db) => {
    const c = db.contestants.find((x) => x.id === id);
    if (!c) return null;
    if (typeof name === "string" && name.trim()) c.name = name.trim();
    if (typeof number === "string") c.number = number.trim();
    return c;
  });
  if (!updated) return res.status(404).json({ error: "Contestant not found." });
  res.json(updated);
});

// DELETE /api/contestants/:id (admin only)
router.delete("/contestants/:id", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const found = withDB((db) => {
    const idx = db.contestants.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    db.contestants.splice(idx, 1);
    db.scores = db.scores.filter((s) => s.contestantId !== id);
    return true;
  });
  if (!found) return res.status(404).json({ error: "Contestant not found." });
  res.status(204).send();
});

export default router;
