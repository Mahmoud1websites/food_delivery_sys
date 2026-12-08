import { z } from "zod";
import { USER_ROLES } from "../enums/statuses";
import { AT_LEAST_ONE, atLeastOneField, email, password, phone, shortText } from "./common";

// Admin-only endpoints. Normal sign-up goes through /api/auth/register.
// `password` is accepted on create only; the service must hash it and never store/return the raw value.
export const createUserSchema = z
  .object({
    full_name: shortText(2, 100),
    phone,
    email,
    password,
    role: z.enum(USER_ROLES, { errorMap: () => ({ message: `Role must be one of: ${USER_ROLES.join(", ")}` }) }).default("customer"),
  })
  .strict();

export const updateUserSchema = z
  .object({
    full_name: shortText(2, 100),
    phone,
    email,
    role: z.enum(USER_ROLES, { errorMap: () => ({ message: `Role must be one of: ${USER_ROLES.join(", ")}` }) }),
  })
  .strict()
  .partial()
  .refine(atLeastOneField, AT_LEAST_ONE);

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
