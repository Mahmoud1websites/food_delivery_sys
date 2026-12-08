import { Router, type Request, type RequestHandler, type Response } from "express";
import { z, ZodObject, ZodRawShape, type AnyZodObject } from "zod";
import { db } from "../../config/database";
import { NotFoundError } from "../../errors/httpErrors";
import { authenticate, authorize } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { paginatedResponse } from "../../utils/pagination";
import { idParam, paginationQuery } from "../../validation/common";
import type { Role } from "../../types/roles";

type Operation = "list" | "get" | "create" | "update" | "delete";

export interface CrudConfig {
  table: string;                  // DB table name
  schema: ZodObject<ZodRawShape>; // Zod schema of the writable columns (POST body)
  select?: string[];              // columns returned (default: all). Use it to hide sensitive columns
  searchColumns?: string[];       // columns that ?search= looks in
  sortable?: string[];            // columns allowed in ?sortBy= (id is always allowed)
  readRoles?: Role[];             // who can GET   (default: any logged-in user)
  writeRoles?: Role[];            // who can POST/PUT/DELETE (default: admin)
  operations?: Operation[];       // which endpoints to expose (default: all five)
}

/**
 * Builds the 5 CRUD endpoints of one entity with validation (task 2)
 * and pagination / search / sorting (task 4).
 *
 * SQL safety: table and column names come ONLY from this developer-written
 * config (never from the client); every VALUE is passed as a $n parameter.
 */
export function createCrudRouter(cfg: CrudConfig) {
  const { table, schema } = cfg;
  const ops = new Set<Operation>(cfg.operations ?? ["list", "get", "create", "update", "delete"]);
  const selectList = cfg.select?.length ? cfg.select.map((c) => `"${c}"`).join(", ") : "*";

  const listQuery = paginationQuery(["id", ...(cfg.sortable ?? [])] as [string, ...string[]]);
  const updateSchema = schema
    .partial()
    .refine((v) => Object.keys(v).length > 0, { message: "At least one field is required" });

  const readGuards = cfg.readRoles ? [authenticate, authorize(...cfg.readRoles)] : [authenticate];
  const writeGuards = [authenticate, authorize(...(cfg.writeRoles ?? ["admin"]))];

  const router = Router();

  /* ---------- LIST: pagination + search + sorting ---------- */
  if (ops.has("list")) {
    router.get(
      "/",
      ...readGuards,
      validate({ query: listQuery }),
      asyncHandler(async (req: Request, res: Response) => {
        const { page, limit, search, sortBy, order } = req.validated.query as z.infer<typeof listQuery>;

        const params: unknown[] = [];
        let where = "";
        if (search && cfg.searchColumns?.length) {
          params.push(`%${search}%`);
          where = "WHERE " + cfg.searchColumns.map((c) => `"${c}"::text ILIKE $1`).join(" OR ");
        }

        // same WHERE as the list, otherwise "total" is wrong when searching
        const count = await db.query(`SELECT COUNT(*)::int AS total FROM "${table}" ${where}`, params);

        // "id" as a tie-breaker keeps the page order stable
        const direction = order === "desc" ? "DESC" : "ASC";
        const orderBy = sortBy === "id" ? `"id" ${direction}` : `"${sortBy}" ${direction}, "id" ASC`;

        const { rows } = await db.query(
          `SELECT ${selectList} FROM "${table}" ${where}
           ORDER BY ${orderBy}
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, (page - 1) * limit]
        );

        res.json(paginatedResponse(rows, count.rows[0].total, page, limit));
      })
    );
  }

  /* ---------- GET ONE ---------- */
  if (ops.has("get")) {
    router.get(
      "/:id",
      ...readGuards,
      validate({ params: idParam }),
      asyncHandler(async (req: Request, res: Response) => {
        const id = req.validated.params.id;
        const { rows } = await db.query(`SELECT ${selectList} FROM "${table}" WHERE "id" = $1`, [id]);
        if (!rows[0]) throw NotFoundError.resource(table, id);
        res.json({ success: true, data: rows[0] });
      })
    );
  }

  /* ---------- CREATE ---------- */
  if (ops.has("create")) {
    router.post(
      "/",
      ...writeGuards,
      validate({ body: schema }),
      asyncHandler(async (req: Request, res: Response) => {
        // after .strict() validation these keys can only be fields of the schema
        const keys = Object.keys(req.body);
        const { rows } = await db.query(
          `INSERT INTO "${table}" (${keys.map((k) => `"${k}"`).join(", ")})
           VALUES (${keys.map((_, i) => `$${i + 1}`).join(", ")})
           RETURNING ${selectList}`,
          keys.map((k) => req.body[k])
        );
        res.status(201).json({ success: true, data: rows[0] });
      })
    );
  }

  /* ---------- UPDATE ---------- */
  if (ops.has("update")) {
    router.put(
      "/:id",
      ...writeGuards,
      validate({ params: idParam, body: updateSchema }),
      asyncHandler(async (req: Request, res: Response) => {
        const id = req.validated.params.id;
        const keys = Object.keys(req.body);
        const { rows } = await db.query(
          `UPDATE "${table}"
           SET ${keys.map((k, i) => `"${k}" = $${i + 1}`).join(", ")}
           WHERE "id" = $${keys.length + 1}
           RETURNING ${selectList}`,
          [...keys.map((k) => req.body[k]), id]
        );
        if (!rows[0]) throw NotFoundError.resource(table, id);
        res.json({ success: true, data: rows[0] });
      })
    );
  }

  /* ---------- DELETE ---------- */
  if (ops.has("delete")) {
    router.delete(
      "/:id",
      ...writeGuards,
      validate({ params: idParam }),
      asyncHandler(async (req: Request, res: Response) => {
        const id = req.validated.params.id;
        const result = await db.query(`DELETE FROM "${table}" WHERE "id" = $1`, [id]);
        if (!result.rowCount) throw NotFoundError.resource(table, id);
        res.json({ success: true, message: "Deleted successfully" });
      })
    );
  }

  return router;
}