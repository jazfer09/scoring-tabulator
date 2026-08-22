import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import type { EventItem, Criterion, Contestant } from "../types";
import { LEVEL_LABELS } from "../types";
import { useToast } from "../Toast";

export default function JudgingPage() {
  const { eventId = "" } = useParams();
  const { notify } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [contestants, setContestants] = useState<Contestant[]>([]);

  const [contestantId, setContestantId] = useState("");
  const [scoreInputs, setScoreInputs] = useState<Record<string, string>>({});
  const [scoredContestantIds, setScoredContestantIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [ev, c, k, myScores] = await Promise.all([
        api.listEvents().then((list) => list.find((e) => e.id === eventId) || null),
        api.listCriteria(eventId),
        api.listContestants(eventId),
        api.listScores(eventId),
      ]);
      setEvent(ev);
      setCriteria(c);
      setContestants(k);
      setScoredContestantIds(new Set((myScores as any[]).map((s) => s.contestantId)));
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  // Load existing scores for the selected contestant so re-opening shows
  // previous entries (editable).
  useEffect(() => {
    async function loadExisting() {
      if (!contestantId) {
        setScoreInputs({});
        return;
      }
      try {
        const existing = await api.listScores(eventId, undefined, contestantId);
        const map: Record<string, string> = {};
        for (const s of existing) {
          map[s.criterionId] = String(s.score);
        }
        setScoreInputs(map);
      } catch {
        setScoreInputs({});
      }
    }
    loadExisting();
  }, [contestantId, eventId]);

  const selectedContestant = useMemo(
    () => contestants.find((c) => c.id === contestantId) || null,
    [contestants, contestantId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contestantId) {
      notify("Pumili ng contestant.", "error");
      return;
    }
    const entries: { criterionId: string; score: number }[] = [];
    for (const c of criteria) {
      const raw = scoreInputs[c.id];
      const n = Number(raw);
      if (raw === undefined || raw === "" || !Number.isFinite(n) || n < 0 || n > 100) {
        notify(`Ilagay ang valid na score (0-100) para sa "${c.name}".`, "error");
        return;
      }
      entries.push({ criterionId: c.id, score: n });
    }
    setSaving(true);
    try {
      await api.submitScores(eventId, contestantId, entries);
      notify("Scores saved.");
      setScoredContestantIds((prev) => new Set(prev).add(contestantId));
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="subtle">Loading event...</p>;
  if (!event) return <p className="subtle">Event not found.</p>;

  const noSetup = criteria.length === 0 || contestants.length === 0;

  return (
    <div>
      <Link to="/judge" className="btn small" style={{ marginBottom: "16px", display: "inline-block" }}>
        &larr; Back to My Events
      </Link>
      <h1>{event.name} &mdash; Judging</h1>
      <p className="subtle">
        <span className="pill gold">{LEVEL_LABELS[event.level]}</span> Pumili ng contestant, ilagay ang
        score per criterion, tapos i-save.
      </p>

      {noSetup ? (
        <div className="card empty-state">
          Kulang pa sa setup ang event na ito (wala pang criteria o contestants). Hintayin munang kompletuhin
          ng admin ang setup.
        </div>
      ) : (
        <div className="card">
          <div className="field" style={{ maxWidth: "420px" }}>
            <label>Contestant / Entry</label>
            <select value={contestantId} onChange={(e) => setContestantId(e.target.value)}>
              <option value="">-- Select Contestant --</option>
              {contestants.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.number ? `#${c.number} - ` : ""}
                  {c.name}
                  {scoredContestantIds.has(c.id) ? " (scored)" : ""}
                </option>
              ))}
            </select>
          </div>

          {contestantId && (
            <form onSubmit={handleSubmit}>
              <h3 style={{ marginTop: "18px" }}>Scoring: {selectedContestant?.name}</h3>
              <table>
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th>Weight</th>
                    <th>Score (0-100)</th>
                  </tr>
                </thead>
                <tbody>
                  {criteria.map((c) => (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{c.weight}%</td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          style={{ width: "90px" }}
                          value={scoreInputs[c.id] ?? ""}
                          onChange={(e) => setScoreInputs((s) => ({ ...s, [c.id]: e.target.value }))}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button className="btn primary" type="submit" style={{ marginTop: "16px" }} disabled={saving}>
                {saving ? "Saving..." : "Save Scores"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
