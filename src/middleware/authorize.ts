import type { Request, Response, NextFunction } from "express";
import { db } from "../config/database";
import { UserRole } from "../enums/userRole";

export async function authorizeAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const result = await db.query("SELECT role FROM users WHERE id = $1", [
    req.userId,
  ]);

  const user = result.rows[0];
  if (!user || user.role !== UserRole.admin) {
    return res.status(403).json({ error: "Access denied" });
  }

  next();
}

export async function authorizeUserAccess(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const result = await db.query("SELECT role FROM users WHERE id = $1", [
    req.userId,
  ]);

  const user = result.rows[0];
  if (!user) {
    return res.status(401).json({ error: "Please log in" });
  }
  const isAdmin = user.role == UserRole.admin;
  const isOwner = Number(req.params.id) == req.userId;

  if (!isAdmin && !isOwner) {
    return res.status(403).json({ error: "Access denied" });
  }
  next();
}
