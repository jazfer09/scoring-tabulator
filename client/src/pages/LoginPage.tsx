import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function LoginPage() {
  const { user, login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Ilagay ang username at password.");
      return;
    }
    setLoading(true);
    try {
      await login(username.trim(), password);
    } catch (e) {
      setError((e as Error).message || "Hindi ma-login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell">
      <div className="card login-card">
        <div className="brand" style={{ justifyContent: "center", marginBottom: "6px" }}>
          <span className="badge">ST</span>
          Scoring Tabulator
        </div>
        <p className="subtle" style={{ textAlign: "center", marginTop: 0 }}>
          Mag-login para magpatuloy.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Username</label>
            <input
              type="text"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          {error && <p className="weight-warning">{error}</p>}
          <button className="btn primary" type="submit" style={{ width: "100%" }} disabled={loading}>
            {loading ? "Logging in..." : "Log In"}
          </button>
        </form>
        <p className="subtle" style={{ fontSize: "0.78rem", marginTop: "16px", textAlign: "center" }}>
          Default admin: <strong>admin</strong> / <strong>admin123</strong> &mdash; palitan agad
          ang password pagkatapos mag-login.
        </p>
      </div>
    </div>
  );
}
