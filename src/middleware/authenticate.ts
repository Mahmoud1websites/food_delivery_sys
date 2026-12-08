import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env";

declare global {
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies.session;
  if (!token) {
    return res.status(401).json({ error: "Please log in" });
  }

  try {
    const secret = env.jwt.secret;
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (typeof payload === "string") throw new Error("Invalid token");

    req.userId = Number(payload.userId!);
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res
        .status(401)
        .json({ error: "Session expired. Please log in again" });
    }
    res.status(401).json({ error: "Please log in" });
  }
}
