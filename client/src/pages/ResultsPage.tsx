import { Fragment, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import type { ResultsResponse } from "../types";
import { LEVEL_LABELS } from "../types";
import { useToast } from "../Toast";

function rankClass(rank: number | null): string {
  if (rank === 1) return "rank-1";
  if (rank === 2) return "rank-2";
  if (rank === 3) return "rank-3";
  return "";
}

export default function ResultsPage({ base }: { base: "admin" | "judge" }) {
  const { eventId = "" } = useParams();
  const { notify } = useToast();
  const [data, setData] = useState<ResultsResponse | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await api.getResults(eventId);
      setData(res);
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000); // auto-refresh so live tally updates while judges are scoring
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  if (!data) return <p className="subtle">Loading results...</p>;

  const { event, criteria, judges, results, weightWarning, totalWeight } = data;
  const backTo = base === "admin" ? "/admin/events" : "/judge";
  const backLabel = base === "admin" ? "Back to Events" : "Back to My Events";

  return (
    <div>
      <Link to={backTo} className="btn small no-print" style={{ marginBottom: "16px", display: "inline-block" }}>
        &larr; {backLabel}
      </Link>
      <h1>{event.name} &mdash; Results &amp; Tally</h1>
      <p className="subtle">
        <span className="pill gold">{LEVEL_LABELS[event.level]}</span> {judges.length} judge
        {judges.length === 1 ? "" : "s"} &middot; {criteria.length} criteria &middot; {results.length}{" "}
        contestant{results.length === 1 ? "" : "s"}
      </p>

      {weightWarning && (
        <div className="card" style={{ borderColor: "var(--danger)" }}>
          <strong style={{ color: "var(--danger)" }}>Warning:</strong> Ang kabuuang weight ng criteria ay{" "}
          {totalWeight}%, hindi 100%. Ayusin sa Setup para tumpak ang final scores.
        </div>
      )}

      <div className="card">
        <div className="card-title-row">
          <h2>Overall Ranking</h2>
          <button className="btn small no-print" onClick={() => window.print()}>
            Print / Export
          </button>
        </div>
        {results.length === 0 ? (
          <p className="subtle">Wala pang contestants na naidagdag.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Contestant</th>
                <th>Final Score</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <Fragment key={r.contestantId}>
                  <tr>
                    <td className={rankClass(r.rank)}>{r.rank ? `#${r.rank}` : "-"}</td>
                    <td>
                      {r.contestantNumber ? `#${r.contestantNumber} - ` : ""}
                      {r.contestantName}
                    </td>
                    <td>{r.finalScore !== null ? r.finalScore.toFixed(2) : "-"}</td>
                    <td>
                      {r.fullyJudged ? (
                        <span className="pill green">Complete</span>
                      ) : (
                        <span className="pill red">Pending</span>
                      )}
                    </td>
                    <td>
                      <button
                        className="btn small no-print"
                        onClick={() => setExpanded(expanded === r.contestantId ? null : r.contestantId)}
                      >
                        {expanded === r.contestantId ? "Hide" : "Breakdown"}
                      </button>
                    </td>
                  </tr>
                  {expanded === r.contestantId && (
                    <tr>
                      <td colSpan={5} style={{ background: "rgba(255,255,255,0.02)" }}>
                        <table>
                          <thead>
                            <tr>
                              <th>Judge</th>
                              {criteria.map((c) => (
                                <th key={c.id}>
                                  {c.name} ({c.weight}%)
                                </th>
                              ))}
                              <th>Judge Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {r.perJudge.map((jr) => (
                              <tr key={jr.judgeId}>
                                <td>{jr.judgeName}</td>
                                {jr.criteriaBreakdown.map((cb) => (
                                  <td key={cb.criterionId}>{cb.rawScore !== null ? cb.rawScore : "-"}</td>
                                ))}
                                <td>
                                  {jr.judgeTotal !== null ? (
                                    jr.judgeTotal.toFixed(2)
                                  ) : (
                                    <span className="pill red">Incomplete</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
