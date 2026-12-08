import { z } from "zod";
import { DELIVERY_STATUS } from "../enums/statuses";
import { AT_LEAST_ONE, atLeastOneField, fk, money, nullableTimestamp } from "./common";

const base = z
  .object({
    order_id: fk,
    driver_id: fk.nullable().optional(), // null = not assigned yet
    status: z.enum(DELIVERY_STATUS, { errorMap: () => ({ message: `Status must be one of: ${DELIVERY_STATUS.join(", ")}` }) }).optional(),
    assigned_at: nullableTimestamp.optional(),
    picked_up_at: nullableTimestamp.optional(),
    delivered_at: nullableTimestamp.optional(),
    driver_fee: money.optional(),
  })
  .strict();

// Timeline must be chronological: assigned_at <= picked_up_at <= delivered_at (when both are present).
const timeline = (v: { assigned_at?: string | null; picked_up_at?: string | null; delivered_at?: string | null }, ctx: z.RefinementCtx) => {
  const t = (s?: string | null) => (s ? Date.parse(s) : undefined);
  const a = t(v.assigned_at), p = t(v.picked_up_at), d = t(v.delivered_at);
  if (a !== undefined && p !== undefined && p < a) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["picked_up_at"], message: "picked_up_at cannot be before assigned_at" });
  }
  if (p !== undefined && d !== undefined && d < p) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["delivered_at"], message: "delivered_at cannot be before picked_up_at" });
  }
  if (a !== undefined && d !== undefined && p === undefined && d < a) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["delivered_at"], message: "delivered_at cannot be before assigned_at" });
  }
};

export const createDeliverySchema = base.superRefine(timeline);
export const updateDeliverySchema = base.partial().refine(atLeastOneField, AT_LEAST_ONE).superRefine(timeline);

export type CreateDeliveryInput = z.infer<typeof createDeliverySchema>;
export type UpdateDeliveryInput = z.infer<typeof updateDeliverySchema>;
