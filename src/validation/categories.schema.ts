import { z } from "zod";
import { AT_LEAST_ONE, atLeastOneField, fk, shortText } from "./common";

const base = z.object({ restaurant_id: fk, name: shortText(2, 80) }).strict();

export const createCategorySchema = base;
export const updateCategorySchema = base.partial().refine(atLeastOneField, AT_LEAST_ONE);

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
