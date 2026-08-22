import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import type { EventItem, Criterion, Contestant, AvailableJudge } from "../types";
import { LEVEL_LABELS } from "../types";
import { useToast } from "../Toast";

type Tab = "criteria" | "contestants" | "judges";

export default function SetupPage() {
  const { eventId = "" } = useParams();
  const { notify } = useToast();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [tab, setTab] = useState<Tab>("criteria");

  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [contestants, setContestants] = useState<Contestant[]>([]);
  const [availableJudges, setAvailableJudges] = useState<AvailableJudge[]>([]);

  const [critName, setCritName] = useState("");
  const [critWeight, setCritWeight] = useState("");
  const [contName, setContName] = useState("");
  const [contNumber, setContNumber] = useState("");

  const loadAll = async () => {
    try {
      const [ev, c, k, aj] = await Promise.all([
        api.listEvents().then((list) => list.find((e) => e.id === eventId) || null),
        api.listCriteria(eventId),
        api.listContestants(eventId),
        api.listAvailableJudges(eventId),
      ]);
      setEvent(ev);
      setCriteria(c);
      setContestants(k);
      setAvailableJudges(aj);
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  const totalWeight = criteria.reduce((s, c) => s + c.weight, 0);

  const addCriterion = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(critWeight);
    if (!critName.trim() || !Number.isFinite(w) || w <= 0) {
      notify("Kailangan ng pangalan at valid na weight (%) ng criterion.", "error");
      return;
    }
    try {
      await api.createCriterion(eventId, critName.trim(), w);
      setCritName("");
      setCritWeight("");
      loadAll();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  const addContestant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contName.trim()) {
      notify("Ilagay ang pangalan ng contestant/entry.", "error");
      return;
    }
    try {
      await api.createContestant(eventId, contName.trim(), contNumber.trim());
      setContName("");
      setContNumber("");
      loadAll();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  const removeCriterion = async (id: string) => {
    if (!confirm("Tanggalin ang criterion na ito?")) return;
    await api.deleteCriterion(id);
    loadAll();
  };
  const removeContestant = async (id: string) => {
    if (!confirm("Tanggalin ang contestant na ito?")) return;
    await api.deleteContestant(id);
    loadAll();
  };

  const toggleJudgeAssignment = async (judge: AvailableJudge) => {
    try {
      if (judge.assigned) {
        await api.unassignJudge(eventId, judge.id);
        notify(`Inalis si ${judge.fullName} sa event na ito.`);
      } else {
        await api.assignJudge(eventId, judge.id);
        notify(`Na-assign si ${judge.fullName} sa event na ito.`);
      }
      loadAll();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  if (!event) return <p className="subtle">Loading event...</p>;

  const assignedCount = availableJudges.filter((j) => j.assigned).length;

  return (
    <div>
      <Link to="/admin/events" className="btn small" style={{ marginBottom: "16px", display: "inline-block" }}>
        &larr; Back to Events
      </Link>
      <h1>{event.name}</h1>
      <p className="subtle">
        <span className="pill gold">{LEVEL_LABELS[event.level]}</span>{" "}
        {event.date ? new Date(event.date + "T00:00:00").toLocaleDateString() : ""}
        {event.schedule ? ` · ${event.schedule}` : ""}
      </p>

      <div className="section-tabs">
        <button className={tab === "criteria" ? "active" : ""} onClick={() => setTab("criteria")}>
          Criteria ({criteria.length})
        </button>
        <button className={tab === "contestants" ? "active" : ""} onClick={() => setTab("contestants")}>
          Contestants / Entries ({contestants.length})
        </button>
        <button className={tab === "judges" ? "active" : ""} onClick={() => setTab("judges")}>
          Judges ({assignedCount})
        </button>
      </div>

      {tab === "criteria" && (
        <div className="card">
          <div className="card-title-row">
            <h2>Judging Criteria</h2>
            <span className={`pill ${totalWeight === 100 ? "green" : "red"}`}>
              Total Weight: {totalWeight}%
            </span>
          </div>
          {totalWeight !== 100 && criteria.length > 0 && (
            <p className="weight-warning">
              Dapat umabot sa 100% ang kabuuang weight ng criteria para tumpak ang final scores.
            </p>
          )}
          <form className="inline-form" onSubmit={addCriterion}>
            <div className="field" style={{ flex: "2 1 200px" }}>
              <label>Criterion Name</label>
              <input
                type="text"
                placeholder="e.g. Costume & Presentation"
                value={critName}
                onChange={(e) => setCritName(e.target.value)}
              />
            </div>
            <div className="field" style={{ flex: "1 1 100px" }}>
              <label>Weight (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                placeholder="30"
                value={critWeight}
                onChange={(e) => setCritWeight(e.target.value)}
              />
            </div>
            <button className="btn primary" type="submit">
              + Add Criterion
            </button>
          </form>

          {criteria.length === 0 ? (
            <p className="subtle" style={{ marginTop: "14px" }}>
              Wala pang criteria. Halimbawa: Costume (30%), Talent (40%), Q&amp;A (30%).
            </p>
          ) : (
            <div style={{ marginTop: "12px" }}>
              {criteria.map((c) => (
                <div className="list-row" key={c.id}>
                  <span>
                    {c.name} <span className="pill gold">{c.weight}%</span>
                  </span>
                  <button className="btn small danger" onClick={() => removeCriterion(c.id)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "contestants" && (
        <div className="card">
          <h2>Contestants / Entries</h2>
          <p className="subtle">Pwedeng contestant, team, section, o entry depende sa event.</p>
          <form className="inline-form" onSubmit={addContestant}>
            <div className="field" style={{ flex: "1 1 100px" }}>
              <label>No. (optional)</label>
              <input type="text" placeholder="1" value={contNumber} onChange={(e) => setContNumber(e.target.value)} />
            </div>
            <div className="field" style={{ flex: "2 1 220px" }}>
              <label>Name</label>
              <input
                type="text"
                placeholder="e.g. Section Rizal"
                value={contName}
                onChange={(e) => setContName(e.target.value)}
              />
            </div>
            <button className="btn primary" type="submit">
              + Add Contestant
            </button>
          </form>

          {contestants.length === 0 ? (
            <p className="subtle" style={{ marginTop: "14px" }}>
              Wala pang naidadagdag na contestant/entry.
            </p>
          ) : (
            <div style={{ marginTop: "12px" }}>
              {contestants.map((c) => (
                <div className="list-row" key={c.id}>
                  <span>
                    {c.number ? <span className="pill gold">#{c.number}</span> : null} {c.name}
                  </span>
                  <button className="btn small danger" onClick={() => removeContestant(c.id)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "judges" && (
        <div className="card">
          <h2>Assign Judges</h2>
          <p className="subtle">
            Piliin ang judge accounts na maka-a-access at maka-score sa event na ito. Gumawa muna ng judge
            account sa <Link to="/admin/users">Users</Link> kung wala pa.
          </p>

          {availableJudges.length === 0 ? (
            <p className="subtle" style={{ marginTop: "14px" }}>
              Wala pang judge account. Pumunta sa <Link to="/admin/users">Users</Link> para gumawa.
            </p>
          ) : (
            <div style={{ marginTop: "12px" }}>
              {availableJudges.map((j) => (
                <div className="list-row" key={j.id}>
                  <span>
                    {j.fullName} <span className="pill gold">@{j.username}</span>
                  </span>
                  <button
                    className={`btn small ${j.assigned ? "danger" : "primary"}`}
                    onClick={() => toggleJudgeAssignment(j)}
                  >
                    {j.assigned ? "Unassign" : "Assign"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
