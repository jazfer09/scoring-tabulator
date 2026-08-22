import { Router } from "express";
import { withDB } from "../db";
import { verifyPassword, signToken } from "../auth";
import { authenticate } from "../middleware/auth";

const router = Router();

// POST /api/auth/login { username, password }
router.post("/login", (req, res) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) {
    return res.status(400).json({ error: "Kailangan ng username at password." });
  }

  const user = withDB((db) =>
    db.users.find((u) => u.username.toLowerCase() === String(username).trim().toLowerCase())
  );

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: "Mali ang username o password." });
  }

  const token = signToken({ sub: user.id, username: user.username, role: user.role });
  res.json({
    token,
    user: { id: user.id, username: user.username, fullName: user.fullName, role: user.role },
  });
});

// GET /api/auth/me - returns the currently logged-in user (for session restore)
router.get("/me", authenticate, (req, res) => {
  const user = withDB((db) => db.users.find((u) => u.id === req.user!.sub));
  if (!user) return res.status(404).json({ error: "User not found." });
  res.json({ id: user.id, username: user.username, fullName: user.fullName, role: user.role });
});

export default router;
