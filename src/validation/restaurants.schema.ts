import { z } from "zod";
import { AT_LEAST_ONE, atLeastOneField, bool, longText, money, phone, shortText } from "./common";

const base = z
  .object({
    name: shortText(2, 120),
    description: longText(1000).nullable().optional(),
    phone,
    delivery_fee: money.optional(), // DB default 0
    is_open: bool.optional(), // DB default true
  })
  .strict();

export const createRestaurantSchema = base;
export const updateRestaurantSchema = base.partial().refine(atLeastOneField, AT_LEAST_ONE);

export type CreateRestaurantInput = z.infer<typeof createRestaurantSchema>;
export type UpdateRestaurantInput = z.infer<typeof updateRestaurantSchema>;
