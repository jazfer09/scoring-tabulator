import { useEffect, useState } from "react";
import { api } from "../api";
import type { ManagedUser, Role } from "../types";
import { useToast } from "../Toast";
import { useAuth } from "../AuthContext";

export default function UsersPage() {
  const { notify } = useToast();
  const { user: me } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<Role>("judge");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.listUsers();
      setUsers(list);
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password || !fullName.trim()) {
      notify("Kailangan ng username, password, at full name.", "error");
      return;
    }
    if (password.length < 4) {
      notify("Dapat hindi bababa sa 4 characters ang password.", "error");
      return;
    }
    setSaving(true);
    try {
      await api.createUser(username.trim(), password, fullName.trim(), role);
      setUsername("");
      setPassword("");
      setFullName("");
      setRole("judge");
      notify("Account created.");
      load();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, label: string) => {
    if (!confirm(`Tanggalin ang account na "${label}"?`)) return;
    try {
      await api.deleteUser(id);
      notify("Account deleted.");
      load();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  const handleRoleToggle = async (u: ManagedUser) => {
    const newRole: Role = u.role === "admin" ? "judge" : "admin";
    try {
      await api.updateUser(u.id, { role: newRole });
      notify("Role updated.");
      load();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  const handleResetPassword = async (u: ManagedUser) => {
    const pw = prompt(`Bagong password para kay ${u.fullName} (min. 4 characters):`);
    if (!pw) return;
    if (pw.length < 4) {
      notify("Dapat hindi bababa sa 4 characters ang password.", "error");
      return;
    }
    try {
      await api.updateUser(u.id, { password: pw });
      notify("Password updated.");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  const admins = users.filter((u) => u.role === "admin");
  const judges = users.filter((u) => u.role === "judge");

  return (
    <div>
      <h1>Users</h1>
      <p className="subtle">
        Dito gumagawa ng admin at judge accounts. Ang judge account ang gagamitin ng bawat hurado
        para mag-login at mag-score ng mga event na naka-assign sa kanila.
      </p>

      <div className="card">
        <div className="card-title-row">
          <h2>Add New Account</h2>
        </div>
        <form className="inline-form" onSubmit={handleCreate}>
          <div className="field" style={{ flex: "1 1 200px" }}>
            <label>Full Name</label>
            <input
              type="text"
              placeholder="e.g. Mr. Dela Cruz"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="field" style={{ flex: "1 1 160px" }}>
            <label>Username</label>
            <input
              type="text"
              placeholder="e.g. jdelacruz"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="field" style={{ flex: "1 1 160px" }}>
            <label>Password</label>
            <input
              type="password"
              placeholder="min. 4 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="field" style={{ flex: "1 1 140px" }}>
            <label>Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="judge">Judge</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button className="btn primary" type="submit" disabled={saving}>
            {saving ? "Saving..." : "+ Add Account"}
          </button>
        </form>
      </div>

      {loading ? (
        <p className="subtle">Loading users...</p>
      ) : (
        <>
          <div className="card">
            <h2>Admins ({admins.length})</h2>
            {admins.map((u) => (
              <div className="list-row" key={u.id}>
                <span>
                  {u.fullName} <span className="pill gold">@{u.username}</span>
                </span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button className="btn small" onClick={() => handleResetPassword(u)}>
                    Reset Password
                  </button>
                  {u.id !== me?.id && (
                    <>
                      <button className="btn small" onClick={() => handleRoleToggle(u)}>
                        Make Judge
                      </button>
                      <button className="btn small danger" onClick={() => handleDelete(u.id, u.fullName)}>
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <h2>Judges ({judges.length})</h2>
            {judges.length === 0 ? (
              <p className="subtle">Wala pang judge account. Gumawa gamit ang form sa itaas.</p>
            ) : (
              judges.map((u) => (
                <div className="list-row" key={u.id}>
                  <span>
                    {u.fullName} <span className="pill gold">@{u.username}</span>
                  </span>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button className="btn small" onClick={() => handleResetPassword(u)}>
                      Reset Password
                    </button>
                    <button className="btn small" onClick={() => handleRoleToggle(u)}>
                      Make Admin
                    </button>
                    <button className="btn small danger" onClick={() => handleDelete(u.id, u.fullName)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
