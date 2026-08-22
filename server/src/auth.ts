import crypto from "crypto";

// Secret used to sign session tokens. Set JWT_SECRET in your environment for
// a real deployment; a random fallback is generated per process start so the
// app still works out of the box for local / LAN use (this just means
// everyone is logged out whenever the server restarts, which is fine for a
// school event tabulator).
const SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// ---------------------------------------------------------------------------
// Password hashing (scrypt, built into Node — no extra dependency needed)
// ---------------------------------------------------------------------------

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString("hex");
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// ---------------------------------------------------------------------------
// Session tokens — a minimal, self-contained signed token (HMAC-SHA256).
// Not a full JWT implementation, but same idea: base64url(payload) +
// base64url(signature), so tokens are tamper-evident without a database
// lookup on every request.
// ---------------------------------------------------------------------------

export interface TokenPayload {
  sub: string; // user id
  username: string;
  role: "admin" | "judge";
  exp: number; // epoch ms
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

export function signToken(payload: Omit<TokenPayload, "exp">): string {
  const full: TokenPayload = { ...payload, exp: Date.now() + TOKEN_TTL_MS };
  const body = base64url(JSON.stringify(full));
  const signature = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf-8")) as TokenPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
