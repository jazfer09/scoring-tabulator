import { Routes, Route, NavLink, Navigate, useParams } from "react-router-dom";
import { useAuth } from "./AuthContext";
import LoginPage from "./pages/LoginPage";
import AdminEventsPage from "./pages/AdminEventsPage";
import UsersPage from "./pages/UsersPage";
import SetupPage from "./pages/SetupPage";
import JudgeDashboardPage from "./pages/JudgeDashboardPage";
import JudgingPage from "./pages/JudgingPage";
import ResultsPage from "./pages/ResultsPage";
import type { Role } from "./types";

function RequireAuth({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="subtle" style={{ padding: "24px" }}>Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <p className="subtle" style={{ padding: "24px" }}>Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/admin/events" : "/judge"} replace />;
}

function EventSubNav({ base }: { base: "admin" | "judge" }) {
  const { eventId } = useParams();
  if (!eventId) return null;
  return (
    <div className="nav-tabs">
      {base === "admin" && (
        <NavLink to={`/admin/events/${eventId}/setup`} className={({ isActive }) => (isActive ? "active" : "")}>
          Setup
        </NavLink>
      )}
      {base === "judge" && (
        <NavLink to={`/judge/events/${eventId}/judge`} className={({ isActive }) => (isActive ? "active" : "")}>
          Judging
        </NavLink>
      )}
      <NavLink to={`/${base}/events/${eventId}/results`} className={({ isActive }) => (isActive ? "active" : "")}>
        Results
      </NavLink>
    </div>
  );
}

function TopNav() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="nav-tabs">
      {user.role === "admin" && (
        <>
          <NavLink to="/admin/events" className={({ isActive }) => (isActive ? "active" : "")}>
            Events
          </NavLink>
          <NavLink to="/admin/users" className={({ isActive }) => (isActive ? "active" : "")}>
            Users
          </NavLink>
        </>
      )}
      {user.role === "judge" && (
        <NavLink to="/judge" className={({ isActive }) => (isActive ? "active" : "")}>
          My Events
        </NavLink>
      )}
    </div>
  );
}

export default function App() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink to="/" className="brand" style={{ textDecoration: "none", color: "inherit" }}>
          <span className="badge">ST</span>
          Scoring Tabulator
        </NavLink>
        <TopNav />
        <Routes>
          <Route path="/admin/events/:eventId/*" element={<EventSubNav base="admin" />} />
          <Route path="/judge/events/:eventId/*" element={<EventSubNav base="judge" />} />
          <Route path="*" element={null} />
        </Routes>
        {user && (
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span className="subtle" style={{ fontSize: "0.85rem" }}>
              {user.fullName} <span className="pill gold">{user.role}</span>
            </span>
            <button className="btn small" onClick={logout}>
              Log Out
            </button>
          </div>
        )}
      </header>

      <main className="content">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<HomeRedirect />} />

          <Route
            path="/admin/events"
            element={
              <RequireAuth roles={["admin"]}>
                <AdminEventsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin/users"
            element={
              <RequireAuth roles={["admin"]}>
                <UsersPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin/events/:eventId/setup"
            element={
              <RequireAuth roles={["admin"]}>
                <SetupPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin/events/:eventId/results"
            element={
              <RequireAuth roles={["admin"]}>
                <ResultsPage base="admin" />
              </RequireAuth>
            }
          />

          <Route
            path="/judge"
            element={
              <RequireAuth roles={["judge"]}>
                <JudgeDashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/judge/events/:eventId/judge"
            element={
              <RequireAuth roles={["judge"]}>
                <JudgingPage />
              </RequireAuth>
            }
          />
          <Route
            path="/judge/events/:eventId/results"
            element={
              <RequireAuth roles={["judge"]}>
                <ResultsPage base="judge" />
              </RequireAuth>
            }
          />

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </main>

      <footer className="app-footer">Scoring Tabulator &middot; built for school events judging &amp; tally</footer>
    </div>
  );
}
