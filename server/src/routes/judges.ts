import { Router } from "express";
import { v4 as uuid } from "uuid";
import { withDB } from "../db";
import { authenticate, requireAdmin } from "../middleware/auth";
import { JudgeInfo } from "../types";

const router = Router();

function assertCanView(req: any, eventId: string, db: any): boolean {
  if (req.user.role === "admin") return true;
  return db.eventJudges.some((ej: any) => ej.eventId === eventId && ej.userId === req.user.sub);
}

// GET /api/events/:eventId/judges - judges assigned to this event.
// Admin can view any event; a judge can only view events they're assigned to.
router.get("/:eventId/judges", authenticate, (req, res) => {
  const { eventId } = req.params;
  const result = withDB((db) => {
    if (!assertCanView(req, eventId, db)) return { forbidden: true } as const;
    const assigned = db.eventJudges.filter((ej) => ej.eventId === eventId);
    const list: JudgeInfo[] = assigned
      .map((ej) => {
        const u = db.users.find((x) => x.id === ej.userId);
        if (!u) return null;
        return { id: u.id, eventId, name: u.fullName, username: u.username };
      })
      .filter((x): x is JudgeInfo => x !== null);
    return { list } as const;
  });
  if ("forbidden" in result) return res.status(403).json({ error: "Wala kang access sa event na ito." });
  res.json(result.list);
});

// GET /api/events/:eventId/available-judges - all judge accounts with an
// "assigned" flag, for the admin assignment UI (admin only).
router.get("/:eventId/available-judges", authenticate, requireAdmin, (req, res) => {
  const { eventId } = req.params;
  const list = withDB((db) => {
    const assignedIds = new Set(
      db.eventJudges.filter((ej) => ej.eventId === eventId).map((ej) => ej.userId)
    );
    return db.users
      .filter((u) => u.role === "judge")
      .map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.fullName,
        assigned: assignedIds.has(u.id),
      }));
  });
  res.json(list);
});

// POST /api/events/:eventId/judges { userId } - assign a judge (admin only)
router.post("/:eventId/judges", authenticate, requireAdmin, (req, res) => {
  const { eventId } = req.params;
  const { userId } = req.body ?? {};
  if (!userId || typeof userId !== "string") {
    return res.status(400).json({ error: "userId is required." });
  }
  const result = withDB((db) => {
    const ev = db.events.find((e) => e.id === eventId);
    const user = db.users.find((u) => u.id === userId && u.role === "judge");
    if (!ev) return { error: "Event not found." } as const;
    if (!user) return { error: "Judge account not found." } as const;
    const already = db.eventJudges.find((ej) => ej.eventId === eventId && ej.userId === userId);
    if (already) return { item: already } as const;
    const item = { id: uuid(), eventId, userId };
    db.eventJudges.push(item);
    return { item } as const;
  });
  if ("error" in result) {
    const status = result.error === "Event not found." ? 404 : 400;
    return res.status(status).json({ error: result.error });
  }
  res.status(201).json(result.item);
});

// DELETE /api/events/:eventId/judges/:userId - unassign (admin only)
router.delete("/:eventId/judges/:userId", authenticate, requireAdmin, (req, res) => {
  const { eventId, userId } = req.params;
  const found = withDB((db) => {
    const idx = db.eventJudges.findIndex((ej) => ej.eventId === eventId && ej.userId === userId);
    if (idx === -1) return false;
    db.eventJudges.splice(idx, 1);
    db.scores = db.scores.filter((s) => !(s.eventId === eventId && s.judgeId === userId));
    return true;
  });
  if (!found) return res.status(404).json({ error: "Assignment not found." });
  res.status(204).send();
});

export default router;
