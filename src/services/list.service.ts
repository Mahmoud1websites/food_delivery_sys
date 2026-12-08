import { db } from "../config/database";
import type { ListConfig, ListQuery, ListScope, PaginatedResponse } from "../types/pagination";
import { paginatedResponse } from "../utils/pagination";
import { buildListQuery } from "../utils/queryBuilder";

/**
 * Generic "GET all" for ANY entity: filters + search + sort + pagination in 2 queries
 * (the page of rows and the total count), run in parallel.
 *
 *   const result = await listRecords(listConfigs.orders, req.query as ListQuery, { customer_id: req.user.id });
 *   res.json(result);
 */
export async function listRecords<T = Record<string, unknown>>(
  config: ListConfig,
  query: ListQuery,
  scope?: ListScope,
): Promise<PaginatedResponse<T>> {
  const built = buildListQuery(config, query, scope);

  const [rows, count] = await Promise.all([
    db.query(built.dataSql, built.dataParams),
    db.query<{ count: number }>(built.countSql, built.countParams),
  ]);

  return paginatedResponse<T>(rows.rows as T[], count.rows[0].count, built.page, built.limit);
}
