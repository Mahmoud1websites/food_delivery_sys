import { z } from "zod";
import type { ListConfig } from "../types/pagination";
import { qInt, qText } from "./query.helpers";

export const PAGINATION = {
  defaultPage: 1,
  defaultLimit: 10,
  maxLimit: 100, // protects the database from ?limit=1000000
  maxPage: 1_000_000, // keeps OFFSET inside a safe integer range
  maxSearchLength: 100,
} as const;

/**
 * Builds the Zod schema for the query string of a "GET all" endpoint from its ListConfig:
 *
 *   ?page=1&limit=10&search=pizza&sortBy=price&order=desc&<entity filters>
 *
 *  - page     : whole number >= 1                (default 1)
 *  - limit    : whole number 1..100              (default 10)
 *  - search   : text, max 100 chars              (optional)
 *  - sortBy   : one of config.sortable           (default config.defaultSort.column)
 *  - order    : asc | desc                       (default config.defaultSort.order)
 *  - filters  : the entity's own filters         (optional)
 * Unknown parameters are rejected (.strict()) so typos like ?limt=5 are not silently ignored.
 */
export const makeListQuery = (config: ListConfig) => {
  const sortable = config.sortable as readonly string[] as [string, ...string[]];

  const filterShape = Object.fromEntries(Object.entries(config.filters).map(([param, def]) => [param, def.schema]));

  const shape = {
    page: qInt("page", 1, PAGINATION.maxPage).transform((v) => (v as number | undefined) ?? PAGINATION.defaultPage),
    limit: qInt("limit", 1, PAGINATION.maxLimit).transform((v) => (v as number | undefined) ?? PAGINATION.defaultLimit),
    search: qText("search", PAGINATION.maxSearchLength),
    sortBy: z
      .enum(sortable, { errorMap: () => ({ message: `sortBy must be one of: ${sortable.join(", ")}` }) })
      .default(config.defaultSort.column),
    order: z
      .enum(["asc", "desc"], { errorMap: () => ({ message: "order must be asc or desc" }) })
      .default(config.defaultSort.order),
    ...filterShape,
  };

  return z
    .object(shape)
    .strict()
    .superRefine((q: Record<string, unknown>, ctx) => {
      // e.g. minTotal must not be greater than maxTotal, from must not be after to
      for (const [low, high] of config.rangePairs ?? []) {
        const a = q[low], b = q[high];
        if (a === undefined || b === undefined) continue;
        const bad = typeof a === "number" && typeof b === "number" ? a > b : typeof a === "string" && typeof b === "string" ? Date.parse(a) > Date.parse(b) : false;
        if (bad) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [low], message: `${low} cannot be greater than ${high}` });
      }
    });
};
