import { Router } from "express";
import { v4 as uuid } from "uuid";
import { withDB } from "../db";
import { authenticate, requireJudge } from "../middleware/auth";

const router = Router();

// GET /api/events/:eventId/scores  (optionally filter ?judgeId=&contestantId=)
// Admin can see all scores for the event; a judge can only see their own.
router.get("/:eventId/scores", authenticate, (req, res) => {
  const { eventId } = req.params;
  const { judgeId, contestantId } = req.query;

  const effectiveJudgeId = req.user!.role === "admin" ? judgeId : req.user!.sub;

  const result = withDB((db) => {
    if (req.user!.role !== "admin") {
      const isAssigned = db.eventJudges.some(
        (ej) => ej.eventId === eventId && ej.userId === req.user!.sub
      );
      if (!isAssigned) return { forbidden: true } as const;
    }
    const list = db.scores.filter(
      (s) =>
        s.eventId === eventId &&
        (!effectiveJudgeId || s.judgeId === effectiveJudgeId) &&
        (!contestantId || s.contestantId === contestantId)
    );
    return { list } as const;
  });

  if ("forbidden" in result) return res.status(403).json({ error: "Wala kang access sa event na ito." });
  res.json(result.list);
});

// POST /api/events/:eventId/scores
// Body: { contestantId, entries: [{ criterionId, score }] }
// The judge is always the logged-in user — you can only submit your own
// scores, never on behalf of someone else. Upserts one score per
// (judge, contestant, criterion).
router.post("/:eventId/scores", authenticate, requireJudge, (req, res) => {
  const { eventId } = req.params;
  const judgeId = req.user!.sub;
  const { contestantId, entries } = req.body ?? {};

  if (!contestantId || !Array.isArray(entries) || entries.length === 0) {
    return res.status(400).json({ error: "contestantId and entries[] are required." });
  }

  for (const e of entries) {
    const s = Number(e?.score);
    if (!e?.criterionId || !Number.isFinite(s) || s < 0 || s > 100) {
      return res.status(400).json({ error: "Each entry needs a criterionId and a score between 0 and 100." });
    }
  }

  const result = withDB((db) => {
    const ev = db.events.find((x) => x.id === eventId);
    if (!ev) return { error: "Event not found." } as const;

    const isAssigned = db.eventJudges.some((ej) => ej.eventId === eventId && ej.userId === judgeId);
    if (!isAssigned) return { error: "Hindi ka assigned na judge sa event na ito." } as const;

    const contestant = db.contestants.find((x) => x.id === contestantId && x.eventId === eventId);
    if (!contestant) return { error: "Contestant not found." } as const;

    const saved = [];
    for (const e of entries) {
      const criterion = db.criteria.find((c) => c.id === e.criterionId && c.eventId === eventId);
      if (!criterion) continue;
      const existing = db.scores.find(
        (s) =>
          s.eventId === eventId &&
          s.judgeId === judgeId &&
          s.contestantId === contestantId &&
          s.criterionId === e.criterionId
      );
      if (existing) {
        existing.score = Number(e.score);
        existing.updatedAt = new Date().toISOString();
        saved.push(existing);
      } else {
        const item = {
          id: uuid(),
          eventId,
          judgeId,
          contestantId,
          criterionId: e.criterionId,
          score: Number(e.score),
          updatedAt: new Date().toISOString(),
        };
        db.scores.push(item);
        saved.push(item);
      }
    }
    return { saved } as const;
  });

  if ("error" in result) {
    const status = result.error === "Event not found." || result.error === "Contestant not found." ? 404 : 403;
    return res.status(status).json({ error: result.error });
  }
  res.status(201).json(result.saved);
});

export default router;
