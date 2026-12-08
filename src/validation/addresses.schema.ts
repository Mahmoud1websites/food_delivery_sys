import { z } from "zod";
import { AT_LEAST_ONE, atLeastOneField, fk, shortText } from "./common";

const base = z.object({ user_id: fk, city: shortText(2, 80), street: shortText(2, 150) }).strict();

export const createAddressSchema = base;
export const updateAddressSchema = base.partial().refine(atLeastOneField, AT_LEAST_ONE);

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
