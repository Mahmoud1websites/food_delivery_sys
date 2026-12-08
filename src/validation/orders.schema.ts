import { z } from "zod";
import { ORDER_STATUS } from "../enums/statuses";
import { AT_LEAST_ONE, atLeastOneField, fk, money, positiveMoney, toCents } from "./common";

const base = z
  .object({
    customer_id: fk,
    restaurant_id: fk,
    address_id: fk,
    status: z.enum(ORDER_STATUS, { errorMap: () => ({ message: `Status must be one of: ${ORDER_STATUS.join(", ")}` }) }).optional(),
    subtotal: positiveMoney,
    delivery_fee: money.optional(), // DB default 0
    total_amount: positiveMoney,
  })
  .strict();

// Business rule: total_amount = subtotal + delivery_fee.
// It can only be checked when the request carries all the numbers it needs; on a partial update
// that omits one of them, the service must re-check after merging with the stored row.
const totalMatches = (v: { subtotal?: number; delivery_fee?: number; total_amount?: number }, ctx: z.RefinementCtx, requireFee: boolean) => {
  if (v.subtotal === undefined || v.total_amount === undefined) return;
  if (v.delivery_fee === undefined && requireFee) return;
  const expected = toCents(v.subtotal) + toCents(v.delivery_fee ?? 0);
  if (toCents(v.total_amount) !== expected) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["total_amount"],
      message: "total_amount must equal subtotal + delivery_fee",
    });
  }
};

export const createOrderSchema = base.superRefine((v, ctx) => totalMatches(v, ctx, false));
export const updateOrderSchema = base
  .partial()
  .refine(atLeastOneField, AT_LEAST_ONE)
  .superRefine((v, ctx) => totalMatches(v, ctx, true));

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
