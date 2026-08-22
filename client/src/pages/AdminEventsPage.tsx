import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { EventItem, Level } from "../types";
import { LEVEL_LABELS, LEVEL_OPTIONS } from "../types";
import { useToast } from "../Toast";

export default function AdminEventsPage() {
  const { notify } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [levelFilter, setLevelFilter] = useState<Level | "">("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [level, setLevel] = useState<Level>("elementary");
  const [date, setDate] = useState("");
  const [schedule, setSchedule] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.listEvents(levelFilter || undefined);
      setEvents(list.slice().reverse());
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notify("Ilagay ang pangalan ng event.", "error");
      return;
    }
    setSaving(true);
    try {
      await api.createEvent({
        name: name.trim(),
        description: description.trim(),
        level,
        date,
        schedule: schedule.trim(),
      });
      setName("");
      setDescription("");
      setDate("");
      setSchedule("");
      notify("Event created.");
      load();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, evName: string) => {
    if (!confirm(`Delete "${evName}"? Mabubura din lahat ng criteria, contestants, judge assignments, at scores nito.`))
      return;
    try {
      await api.deleteEvent(id);
      notify("Event deleted.");
      load();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  return (
    <div>
      <h1>Events</h1>
      <p className="subtle">
        Gumawa ng event (Buwan ng Wika, Acquaintance Party, Intrams, atbp.), itakda ang level, petsa, at
        schedule, tapos i-setup ang criteria, contestants, at judges.
      </p>

      <div className="card">
        <div className="card-title-row">
          <h2>Add New Event</h2>
        </div>
        <form className="inline-form" onSubmit={handleCreate}>
          <div className="field" style={{ flex: "2 1 220px" }}>
            <label>Event Name</label>
            <input
              type="text"
              placeholder="e.g. Buwan ng Wika 2026"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field" style={{ flex: "1 1 180px" }}>
            <label>Level / Category</label>
            <select value={level} onChange={(e) => setLevel(e.target.value as Level)}>
              {LEVEL_OPTIONS.map((lv) => (
                <option key={lv} value={lv}>
                  {LEVEL_LABELS[lv]}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ flex: "1 1 160px" }}>
            <label>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field" style={{ flex: "1 1 220px" }}>
            <label>Schedule</label>
            <input
              type="text"
              placeholder="e.g. 9:00 AM - 12:00 NN, Auditorium"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
            />
          </div>
          <div className="field" style={{ flex: "2 1 260px" }}>
            <label>Description (optional)</label>
            <input
              type="text"
              placeholder="e.g. Best Costume Category"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <button className="btn primary" type="submit" disabled={saving}>
            {saving ? "Saving..." : "+ Add Event"}
          </button>
        </form>
      </div>

      <div className="card-title-row" style={{ marginBottom: "12px" }}>
        <h2 style={{ margin: 0 }}>All Events</h2>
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
        <div className="card empty-state">Wala pang events sa filter na ito.</div>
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
                <Link className="btn small" to={`/admin/events/${ev.id}/setup`}>
                  Setup
                </Link>
                <Link className="btn small" to={`/admin/events/${ev.id}/results`}>
                  Results
                </Link>
                <button
                  className="btn small danger"
                  onClick={(e) => {
                    e.preventDefault();
                    handleDelete(ev.id, ev.name);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
