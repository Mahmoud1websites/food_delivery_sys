import type { PaginatedResponse, PaginationMeta } from "../types/pagination";

/** Rows to skip for a 1-based page number. */
export const toOffset = (page: number, limit: number): number => (page - 1) * limit;

export const buildPaginationMeta = (total: number, page: number, limit: number): PaginationMeta => {
  const totalPages = Math.ceil(total / limit); // 0 when there are no records
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1 && totalPages > 0,
  };
};

/**
 * Standard response of every "GET all" endpoint:
 * {
 *   "success": true,
 *   "data": [ ...records of this page... ],
 *   "pagination": { "total": 42, "page": 2, "limit": 10, "totalPages": 5, "hasNextPage": true, "hasPrevPage": true }
 * }
 * Asking for a page beyond the last one is NOT an error: you get data: [] with the correct totals.
 */
export const paginatedResponse = <T>(data: T[], total: number, page: number, limit: number): PaginatedResponse<T> => ({
  success: true,
  data,
  pagination: buildPaginationMeta(total, page, limit),
});
