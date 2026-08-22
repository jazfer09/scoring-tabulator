import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { EventItem, Level } from "../types";
import { LEVEL_LABELS, LEVEL_OPTIONS } from "../types";
import { useToast } from "../Toast";

export default function JudgeDashboardPage() {
  const { notify } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [levelFilter, setLevelFilter] = useState<Level | "">("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.listEvents(levelFilter || undefined);
      setEvents(list);
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelFilter]);

  return (
    <div>
      <h1>My Events</h1>
      <p className="subtle">Ito ang mga event na naka-assign sa iyo bilang judge.</p>

      <div className="card-title-row" style={{ marginBottom: "12px" }}>
        <h2 style={{ margin: 0 }}>Assigned Events</h2>
        <div className="field" style={{ margin: 0, minWidth: "220px" }}>
          <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value as Level | "")}>
            <option value="">All Levels</option>
            {LEVEL_OPTIONS.map((lv) => (
              <option key={lv} value={lv}>
                {LEVEL_LABELS[lv]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="subtle">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="card empty-state">
          Wala ka pang naka-assign na event. Hintayin na i-assign ka ng admin sa isang event.
        </div>
      ) : (
        <div className="event-list">
          {events.map((ev) => (
            <div key={ev.id} className="event-card">
              <div>
                <span className="pill gold">{LEVEL_LABELS[ev.level]}</span>
                <div className="event-name" style={{ marginTop: "8px" }}>
                  {ev.name}
                </div>
                <div className="event-desc">{ev.description || "\u00A0"}</div>
                <div className="event-desc">
                  {ev.date ? new Date(ev.date + "T00:00:00").toLocaleDateString() : "No date set"}
                  {ev.schedule ? ` · ${ev.schedule}` : ""}
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Link className="btn small primary" to={`/judge/events/${ev.id}/judge`}>
                  Judge Now
                </Link>
                <Link className="btn small" to={`/judge/events/${ev.id}/results`}>
                  Results
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
