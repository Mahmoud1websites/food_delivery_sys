import { z } from "zod";
import { ORDER_ITEM_STATUS } from "../enums/statuses";
import { AT_LEAST_ONE, atLeastOneField, fk, positiveMoney } from "./common";

const base = z
  .object({
    order_id: fk,
    menu_item_id: fk,
    quantity: z
      .number({ required_error: "Quantity is required", invalid_type_error: "Quantity must be a number" })
      .int("Quantity must be a whole number")
      .min(1, "Quantity must be at least 1") // DB check: quantity > 0
      .max(100, "Quantity must be at most 100"),
    unit_price: positiveMoney,
    status: z.enum(ORDER_ITEM_STATUS, { errorMap: () => ({ message: `Status must be one of: ${ORDER_ITEM_STATUS.join(", ")}` }) }).optional(),
  })
  .strict();

export const createOrderItemSchema = base;
export const updateOrderItemSchema = base.partial().refine(atLeastOneField, AT_LEAST_ONE);

export type CreateOrderItemInput = z.infer<typeof createOrderItemSchema>;
export type UpdateOrderItemInput = z.infer<typeof updateOrderItemSchema>;
