import { Router } from "express";
import { withDB } from "../db";
import { authenticate } from "../middleware/auth";

const router = Router();

// GET /api/events/:eventId/results
// Returns full tally: per-judge weighted scores per contestant, final average,
// ranking, and a completeness check (has every judge scored every criterion
// for every contestant). Admin can view any event; a judge can only view
// events they're assigned to.
router.get("/:eventId/results", authenticate, (req, res) => {
  const { eventId } = req.params;

  const data = withDB((db) => {
    const event = db.events.find((e) => e.id === eventId);
    if (!event) return null;

    if (req.user!.role !== "admin") {
      const isAssigned = db.eventJudges.some(
        (ej) => ej.eventId === eventId && ej.userId === req.user!.sub
      );
      if (!isAssigned) return { forbidden: true } as const;
    }

    const criteria = db.criteria.filter((c) => c.eventId === eventId);
    const contestants = db.contestants.filter((c) => c.eventId === eventId);
    const judges = db.eventJudges
      .filter((ej) => ej.eventId === eventId)
      .map((ej) => {
        const u = db.users.find((x) => x.id === ej.userId);
        return u ? { id: u.id, name: u.fullName } : null;
      })
      .filter((j): j is { id: string; name: string } => j !== null);
    const scores = db.scores.filter((s) => s.eventId === eventId);

    const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);

    const contestantResults = contestants.map((contestant) => {
      const perJudge = judges.map((judge) => {
        const judgeScores = scores.filter(
          (s) => s.judgeId === judge.id && s.contestantId === contestant.id
        );
        const criteriaBreakdown = criteria.map((crit) => {
          const found = judgeScores.find((s) => s.criterionId === crit.id);
          const raw = found ? found.score : null;
          const weighted = raw !== null ? (raw * crit.weight) / 100 : null;
          return {
            criterionId: crit.id,
            criterionName: crit.name,
            weight: crit.weight,
            rawScore: raw,
            weightedScore: weighted,
          };
        });
        const scored = criteriaBreakdown.filter((c) => c.rawScore !== null);
        const complete = scored.length === criteria.length && criteria.length > 0;
        const judgeTotal = complete
          ? criteriaBreakdown.reduce((sum, c) => sum + (c.weightedScore ?? 0), 0)
          : null;
        return {
          judgeId: judge.id,
          judgeName: judge.name,
          criteriaBreakdown,
          complete,
          judgeTotal,
        };
      });

      const completedJudgeTotals = perJudge
        .filter((j) => j.complete && j.judgeTotal !== null)
        .map((j) => j.judgeTotal as number);

      const finalScore =
        completedJudgeTotals.length > 0
          ? completedJudgeTotals.reduce((a, b) => a + b, 0) / completedJudgeTotals.length
          : null;

      const fullyJudged = judges.length > 0 && completedJudgeTotals.length === judges.length;

      return {
        contestantId: contestant.id,
        contestantName: contestant.name,
        contestantNumber: contestant.number || "",
        perJudge,
        finalScore,
        fullyJudged,
      };
    });

    // Rank contestants that have a final score, highest first.
    const ranked = [...contestantResults]
      .filter((c) => c.finalScore !== null)
      .sort((a, b) => (b.finalScore as number) - (a.finalScore as number));

    const withRank = contestantResults.map((c) => {
      const rankIndex = ranked.findIndex((r) => r.contestantId === c.contestantId);
      return { ...c, rank: rankIndex === -1 ? null : rankIndex + 1 };
    });

    withRank.sort((a, b) => {
      if (a.rank === null && b.rank === null) return 0;
      if (a.rank === null) return 1;
      if (b.rank === null) return -1;
      return a.rank - b.rank;
    });

    return {
      event,
      criteria,
      judges,
      contestants,
      totalWeight,
      weightWarning: criteria.length > 0 && totalWeight !== 100,
      results: withRank,
    } as const;
  });

  if (!data) return res.status(404).json({ error: "Event not found." });
  if ("forbidden" in data) return res.status(403).json({ error: "Wala kang access sa event na ito." });
  res.json(data);
});

export default router;
