import { z } from "zod";
import { AT_LEAST_ONE, atLeastOneField, bool, fk, imageUrl, longText, positiveMoney, shortText } from "./common";

const base = z
  .object({
    category_id: fk,
    name: shortText(2, 120),
    description: longText(1000).nullable().optional(),
    price: positiveMoney, // DB check: price > 0
    image_url: imageUrl.nullable().optional(),
    is_available: bool.optional(), // DB default true
  })
  .strict();

export const createMenuItemSchema = base;
export const updateMenuItemSchema = base.partial().refine(atLeastOneField, AT_LEAST_ONE);

export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
