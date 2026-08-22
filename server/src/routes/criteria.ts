import { Router } from "express";
import { v4 as uuid } from "uuid";
import { withDB } from "../db";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

function canView(req: any, eventId: string, db: any): boolean {
  if (req.user.role === "admin") return true;
  return db.eventJudges.some((ej: any) => ej.eventId === eventId && ej.userId === req.user.sub);
}

// GET /api/events/:eventId/criteria
router.get("/:eventId/criteria", authenticate, (req, res) => {
  const { eventId } = req.params;
  const result = withDB((db) => {
    if (!canView(req, eventId, db)) return { forbidden: true } as const;
    return { list: db.criteria.filter((c) => c.eventId === eventId) } as const;
  });
  if ("forbidden" in result) return res.status(403).json({ error: "Wala kang access sa event na ito." });
  res.json(result.list);
});

// POST /api/events/:eventId/criteria { name, weight } (admin only)
router.post("/:eventId/criteria", authenticate, requireAdmin, (req, res) => {
  const { eventId } = req.params;
  const { name, weight } = req.body ?? {};
  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Criterion name is required." });
  }
  const w = Number(weight);
  if (!Number.isFinite(w) || w <= 0 || w > 100) {
    return res.status(400).json({ error: "Weight must be a number between 1 and 100." });
  }
  const result = withDB((db) => {
    const ev = db.events.find((e) => e.id === eventId);
    if (!ev) return null;
    const item = { id: uuid(), eventId, name: name.trim(), weight: w };
    db.criteria.push(item);
    return item;
  });
  if (!result) return res.status(404).json({ error: "Event not found." });
  res.status(201).json(result);
});

// PUT /api/criteria/:id { name?, weight? } (admin only)
router.put("/criteria/:id", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { name, weight } = req.body ?? {};
  const updated = withDB((db) => {
    const c = db.criteria.find((x) => x.id === id);
    if (!c) return null;
    if (typeof name === "string" && name.trim()) c.name = name.trim();
    if (weight !== undefined) {
      const w = Number(weight);
      if (Number.isFinite(w) && w > 0 && w <= 100) c.weight = w;
    }
    return c;
  });
  if (!updated) return res.status(404).json({ error: "Criterion not found." });
  res.json(updated);
});

// DELETE /api/criteria/:id (admin only)
router.delete("/criteria/:id", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const found = withDB((db) => {
    const idx = db.criteria.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    db.criteria.splice(idx, 1);
    db.scores = db.scores.filter((s) => s.criterionId !== id);
    return true;
  });
  if (!found) return res.status(404).json({ error: "Criterion not found." });
  res.status(204).send();
});

export default router;
