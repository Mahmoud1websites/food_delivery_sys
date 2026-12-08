import type { ListConfig, ListQuery, ListScope } from "../types/pagination";
import { toOffset } from "./pagination";

const ErrorCodes = {
  INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
  BAD_REQUEST: "BAD_REQUEST",
} as const;

class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
    _details?: unknown,
    public readonly expose = true,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export interface BuiltListQuery {
  dataSql: string;
  dataParams: unknown[];
  countSql: string;
  countParams: unknown[];
  page: number;
  limit: number;
}

/** Quote an identifier. Identifiers only ever come from a ListConfig (developer code), never from the client. */
const ident = (name: string) => `"${name.replace(/"/g, '""')}"`;

/** Escape LIKE wildcards so a search for "50%" or "a_b" is treated as plain text. */
export const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

/**
 * Turns an already-validated list query into SQL for "search + filter + sort + paginate".
 * Pure function (no database access) so it is easy to unit-test.
 *
 * Safety rules:
 *   - table / column names come ONLY from the ListConfig whitelist
 *   - every value is a $n parameter  -> no SQL injection
 *   - ORDER BY always ends with the id so pages never overlap or skip rows
 */
export function buildListQuery(config: ListConfig, query: ListQuery, scope: ListScope = {}): BuiltListQuery {
  const params: unknown[] = [];
  const conditions: string[] = [];
  const bind = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };

  // 1. server-side scope (e.g. a customer may only see their own orders)
  for (const [column, value] of Object.entries(scope)) {
    if (!config.scopable?.includes(column)) {
      throw new AppError(`"${column}" is not a scopable column of ${config.name}`, 500, ErrorCodes.INTERNAL_SERVER_ERROR, undefined, false);
    }
    conditions.push(`${ident(column)} = ${bind(value)}`);
  }

  // 2. filters  (?status=pending&minTotal=10 ...)
  for (const [param, def] of Object.entries(config.filters)) {
    const value = query[param];
    if (value === undefined) continue;
    const col = ident(def.column);
    switch (def.op) {
      case "eq": conditions.push(`${col} = ${bind(value)}`); break;
      case "gte": conditions.push(`${col} >= ${bind(value)}`); break;
      case "lte": conditions.push(`${col} <= ${bind(value)}`); break;
      case "contains": conditions.push(`${col}::text ILIKE ${bind(`%${escapeLike(String(value))}%`)} ESCAPE '\\'`); break;
    }
  }

  // 3. search  (?search=pizza) -> OR across the searchable columns
  if (query.search && config.searchColumns.length > 0) {
    const p = bind(`%${escapeLike(query.search)}%`);
    conditions.push(`(${config.searchColumns.map((c) => `${ident(c)}::text ILIKE ${p} ESCAPE '\\'`).join(" OR ")})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  // 4. sorting (whitelist check again, in case validate() was forgotten on a route)
  if (!config.sortable.includes(query.sortBy)) {
    throw new AppError(`sortBy must be one of: ${config.sortable.join(", ")}`, 400, ErrorCodes.BAD_REQUEST);
  }
  const direction = query.order === "desc" ? "DESC" : "ASC";
  const tieBreaker = query.sortBy === "id" ? "" : `, ${ident("id")} ASC`;
  const orderBy = `ORDER BY ${ident(query.sortBy)} ${direction} NULLS LAST${tieBreaker}`;

  // 5. pagination
  const { page, limit } = query;
  if (!Number.isInteger(page) || !Number.isInteger(limit) || page < 1 || limit < 1) {
    throw new AppError("page and limit must be positive whole numbers", 400, ErrorCodes.BAD_REQUEST);
  }

  const table = ident(config.table);
  const filterParams = [...params];
  const limitPlaceholder = bind(limit);
  const offsetPlaceholder = bind(toOffset(page, limit));

  return {
    dataSql: `SELECT ${config.select.map(ident).join(", ")} FROM ${table} ${where} ${orderBy} LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`.replace(/\s+/g, " "),
    dataParams: params,
    countSql: `SELECT COUNT(*)::int AS count FROM ${table} ${where}`.replace(/\s+/g, " "),
    countParams: filterParams,
    page,
    limit,
  };
}
