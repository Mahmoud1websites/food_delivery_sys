import type { ZodTypeAny } from "zod";

export type SortOrder = "asc" | "desc";

/** Metadata returned with every "GET all" response. */
export interface PaginationMeta {
  total: number; // total number of records matching the filters
  page: number; // current page (1-based)
  limit: number; // page size
  totalPages: number; // ceil(total / limit)  (0 when there are no records)
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: PaginationMeta;
}

/** How a query-string filter maps to a SQL condition. */
export type FilterOp = "eq" | "gte" | "lte" | "contains";

export interface FilterDef {
  column: string; // real DB column (never taken from the client)
  op: FilterOp;
  schema: ZodTypeAny; // validates + converts the raw query-string value
}

/** One config per entity: it drives BOTH query validation and the SQL that is built. */
export interface ListConfig {
  name: string; // used in error messages
  table: string;
  select: readonly string[]; // columns returned (list them explicitly to hide secrets like password_hash)
  searchColumns: readonly string[]; // columns searched by ?search=
  sortable: readonly string[]; // columns allowed in ?sortBy=
  defaultSort: { column: string; order: SortOrder };
  filters: Record<string, FilterDef>; // key = query-string parameter name
  rangePairs?: ReadonlyArray<readonly [low: string, high: string]>; // e.g. ["minTotal","maxTotal"]
  scopable?: readonly string[]; // columns the server may force (e.g. customer_id = logged-in user)
}

/** Server-side restriction added to the WHERE clause (never comes from the client). */
export type ListScope = Record<string, string | number>;

/** What validate({query}) leaves on req.query for a list endpoint. */
export type ListQuery = {
  page: number;
  limit: number;
  search?: string;
  sortBy: string;
  order: SortOrder;
} & Record<string, unknown>;
