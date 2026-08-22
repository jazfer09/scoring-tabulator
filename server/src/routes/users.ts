import { Router } from "express";
import { v4 as uuid } from "uuid";
import { withDB } from "../db";
import { hashPassword } from "../auth";
import { authenticate, requireAdmin } from "../middleware/auth";
import { Role } from "../types";

const router = Router();

function toPublic(u: { id: string; username: string; fullName: string; role: Role; createdAt: string }) {
  return { id: u.id, username: u.username, fullName: u.fullName, role: u.role, createdAt: u.createdAt };
}

// GET /api/users - list all accounts (admin only)
router.get("/", authenticate, requireAdmin, (_req, res) => {
  const users = withDB((db) => db.users.map(toPublic));
  res.json(users);
});

// POST /api/users { username, password, fullName, role } (admin only)
router.post("/", authenticate, requireAdmin, (req, res) => {
  const { username, password, fullName, role } = req.body ?? {};
  if (!username || typeof username !== "string" || !username.trim()) {
    return res.status(400).json({ error: "Username is required." });
  }
  if (!password || typeof password !== "string" || password.length < 4) {
    return res.status(400).json({ error: "Password must be at least 4 characters." });
  }
  if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
    return res.status(400).json({ error: "Full name is required." });
  }
  if (role !== "admin" && role !== "judge") {
    return res.status(400).json({ error: "Role must be 'admin' or 'judge'." });
  }

  const result = withDB((db) => {
    const exists = db.users.some(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase()
    );
    if (exists) return { error: "Username is already taken." } as const;
    const user = {
      id: uuid(),
      username: username.trim(),
      passwordHash: hashPassword(password),
      fullName: fullName.trim(),
      role: role as Role,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    return { user } as const;
  });

  if ("error" in result) return res.status(409).json({ error: result.error });
  res.status(201).json(toPublic(result.user));
});

// PUT /api/users/:id { fullName?, role?, password? } (admin only)
router.put("/:id", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { fullName, role, password } = req.body ?? {};

  const result = withDB((db) => {
    const user = db.users.find((u) => u.id === id);
    if (!user) return { error: "User not found." } as const;

    if (role !== undefined && role !== "admin" && role !== "judge") {
      return { error: "Role must be 'admin' or 'judge'." } as const;
    }
    // Prevent demoting/removing the very last admin account.
    if (role === "judge" && user.role === "admin") {
      const otherAdmins = db.users.filter((u) => u.role === "admin" && u.id !== id);
      if (otherAdmins.length === 0) {
        return { error: "Hindi pwedeng alisin ang huling admin account." } as const;
      }
    }

    if (typeof fullName === "string" && fullName.trim()) user.fullName = fullName.trim();
    if (role === "admin" || role === "judge") user.role = role;
    if (typeof password === "string" && password.length > 0) {
      if (password.length < 4) return { error: "Password must be at least 4 characters." } as const;
      user.passwordHash = hashPassword(password);
    }
    return { user } as const;
  });

  if ("error" in result) {
    const status = result.error === "User not found." ? 404 : 400;
    return res.status(status).json({ error: result.error });
  }
  res.json(toPublic(result.user));
});

// DELETE /api/users/:id (admin only)
router.delete("/:id", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;

  if (req.user!.sub === id) {
    return res.status(400).json({ error: "Hindi mo pwedeng tanggalin ang sarili mong account." });
  }

  const result = withDB((db) => {
    const user = db.users.find((u) => u.id === id);
    if (!user) return { error: "User not found." } as const;
    if (user.role === "admin") {
      const otherAdmins = db.users.filter((u) => u.role === "admin" && u.id !== id);
      if (otherAdmins.length === 0) {
        return { error: "Hindi pwedeng tanggalin ang huling admin account." } as const;
      }
    }
    db.users = db.users.filter((u) => u.id !== id);
    db.eventJudges = db.eventJudges.filter((ej) => ej.userId !== id);
    db.scores = db.scores.filter((s) => s.judgeId !== id);
    return { ok: true } as const;
  });

  if ("error" in result) {
    const status = result.error === "User not found." ? 404 : 400;
    return res.status(status).json({ error: result.error });
  }
  res.status(204).send();
});

export default router;
