import { z } from "zod";
import { PAYMENT_METHOD, PAYMENT_STATUS } from "../enums/statuses";
import { AT_LEAST_ONE, atLeastOneField, fk, nullableTimestamp, positiveMoney } from "./common";

const base = z
  .object({
    order_id: fk,
    method: z.enum(PAYMENT_METHOD, { errorMap: () => ({ message: `Method must be one of: ${PAYMENT_METHOD.join(", ")}` }) }).optional(),
    status: z.enum(PAYMENT_STATUS, { errorMap: () => ({ message: `Status must be one of: ${PAYMENT_STATUS.join(", ")}` }) }).optional(),
    amount: positiveMoney,
    paid_at: nullableTimestamp.optional(),
  })
  .strict();

// paid_at only makes sense for a paid payment (checked when both fields are in the request).
const paidAtRule = (v: { status?: string; paid_at?: string | null }, ctx: z.RefinementCtx) => {
  if (v.paid_at && v.status !== undefined && v.status !== "paid") {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["paid_at"], message: "paid_at can only be set when status is 'paid'" });
  }
};

export const createPaymentSchema = base.superRefine(paidAtRule);
export const updatePaymentSchema = base.partial().refine(atLeastOneField, AT_LEAST_ONE).superRefine(paidAtRule);

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>;
