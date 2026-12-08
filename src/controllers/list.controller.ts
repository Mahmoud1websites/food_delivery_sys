import type { Request } from "express";
import { listRecords } from "../services/list.service";
import type { ListConfig, ListQuery, ListScope } from "../types/pagination";
import { asyncHandler } from "../utils/asyncHandler";

/**
 * Ready-made "GET all" controller for an entity.
 *
 *   router.get("/", authenticate, validate({ query: ordersListQuery }), listController(listConfigs.orders));
 *
 * `getScope` is optional: use it when some roles may only see their own rows, e.g.
 *   listController(listConfigs.orders, (req) => (req.user?.role === "customer" ? { customer_id: req.user.id } : undefined))
 */
export const listController = (config: ListConfig, getScope?: (req: Request) => ListScope | undefined) =>
  asyncHandler(async (req, res) => {
    const result = await listRecords(config, req.query as unknown as ListQuery, getScope?.(req));
    res.status(200).json(result);
  });
