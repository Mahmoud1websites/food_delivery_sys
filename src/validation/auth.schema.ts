import { z } from "zod";
import { email, password, phone, shortText } from "./common";

// .strict() => unknown keys (e.g. "role": "admin") are rejected, so nobody can promote themselves.
export const registerSchema = z
  .object({
    full_name: shortText(2, 100),
    email,
    phone,
    password,
  })
  .strict();

// Login does not re-check the password strength rules (old accounts must still be able to log in);
// it only makes sure the value exists and is not absurdly long.
export const loginSchema = z
  .object({
    email,
    password: z
      .string({ required_error: "Password is required", invalid_type_error: "Password must be text" })
      .min(1, "Password is required")
      .max(72, "Password must be at most 72 characters"),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
