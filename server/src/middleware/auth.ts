import { Request, Response, NextFunction } from "express";
import { verifyToken, TokenPayload } from "../auth";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Hindi naka-login. Mag-login muna." });
  }
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Expired o invalid ang session. Mag-login ulit." });
  }
  req.user = payload;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access lang ang pwede dito." });
  }
  next();
}

export function requireJudge(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "judge") {
    return res.status(403).json({ error: "Judge access lang ang pwede dito." });
  }
  next();
}
