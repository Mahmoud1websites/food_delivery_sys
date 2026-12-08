import { z } from "zod";

/* =====================================================================
 * Reusable building blocks for every schema in src/validation.
 * Each block mirrors a column type of the database (see 01_schema.sql).
 * ===================================================================== */

/* ---------- identifiers ---------- */

// BIGINT primary / foreign keys. `.safe()` keeps the number inside JS's exact-integer range.
const idNumber = (label: string) =>
  z
    .number({ required_error: `${label} is required`, invalid_type_error: `${label} must be a number` })
    .int(`${label} must be an integer`)
    .positive(`${label} must be greater than 0`)
    .safe(`${label} is too large`);

// Route parameter  /:id   (arrives as a string -> coerced to a number)
export const idParam = z
  .object({
    id: z.coerce
      .number({ invalid_type_error: "id must be a number" })
      .int("id must be an integer")
      .positive("id must be greater than 0")
      .safe("id is too large"),
  })
  .strict();

// Foreign key sent in a request body (e.g. restaurant_id)
export const fk = idNumber("Value");

/* ---------- text ---------- */

export const shortText = (min: number, max: number) =>
  z
    .string({ required_error: "Required", invalid_type_error: "Must be text" })
    .trim()
    .min(min, `Must be at least ${min} characters`)
    .max(max, `Must be at most ${max} characters`);

export const longText = (max = 1000) =>
  z.string({ invalid_type_error: "Must be text" }).trim().max(max, `Must be at most ${max} characters`);

export const email = z
  .string({ required_error: "Email is required", invalid_type_error: "Email must be text" })
  .trim()
  .toLowerCase()
  .email("Invalid email format")
  .max(255, "Email must be at most 255 characters");

// varchar(20): optional "+", then 7-15 digits
export const phone = z
  .string({ required_error: "Phone is required", invalid_type_error: "Phone must be text" })
  .trim()
  .regex(/^\+?[0-9]{7,15}$/, "Invalid phone number (7-15 digits, optional leading +)");

// bcrypt only reads the first 72 bytes, so we cap the length at 72.
export const password = z
  .string({ required_error: "Password is required", invalid_type_error: "Password must be text" })
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Za-z]/, "Password must contain at least one letter")
  .regex(/[0-9]/, "Password must contain at least one number");

export const imageUrl = z
  .string({ invalid_type_error: "Must be text" })
  .trim()
  .url("Must be a valid URL")
  .max(500, "URL must be at most 500 characters")
  .refine((v) => /^https?:\/\//i.test(v), "URL must start with http:// or https://");

/* ---------- numbers ---------- */

// NUMERIC(10,2): 0 .. 99,999,999.99 with at most 2 decimals
export const money = z
  .number({ required_error: "Required", invalid_type_error: "Must be a number" })
  .nonnegative("Cannot be negative")
  .max(99999999.99, "Value is too large")
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, "At most 2 decimal places");

export const positiveMoney = money.refine((v) => v > 0, "Must be greater than 0");

// NUMERIC(9,6): latitude -90..90, longitude -180..180, at most 6 decimals
const maxSixDecimals = (v: number) => Math.abs(v * 1e6 - Math.round(v * 1e6)) < 1e-4;
export const latitude = z
  .number({ required_error: "Latitude is required", invalid_type_error: "Latitude must be a number" })
  .min(-90, "Latitude must be between -90 and 90")
  .max(90, "Latitude must be between -90 and 90")
  .refine(maxSixDecimals, "At most 6 decimal places");
export const longitude = z
  .number({ required_error: "Longitude is required", invalid_type_error: "Longitude must be a number" })
  .min(-180, "Longitude must be between -180 and 180")
  .max(180, "Longitude must be between -180 and 180")
  .refine(maxSixDecimals, "At most 6 decimal places");

export const bool = z.boolean({ invalid_type_error: "Must be true or false" });

/* ---------- dates ---------- */

// ISO 8601 with timezone, e.g. 2026-12-03T10:30:00Z or 2026-12-03T12:30:00+02:00
export const timestamp = z
  .string({ invalid_type_error: "Must be an ISO 8601 date-time" })
  .datetime({ offset: true, message: "Must be an ISO 8601 date-time, e.g. 2026-12-03T10:30:00Z" });
export const nullableTimestamp = timestamp.nullable();

/* ---------- helpers ---------- */

// PUT/PATCH bodies: every field optional, but an empty object is rejected.
export const atLeastOneField = <T extends object>(v: T) => Object.values(v).some((x) => x !== undefined);
export const AT_LEAST_ONE = { message: "At least one field is required" } as const;

// Compare two money values safely (in cents) to avoid 0.1 + 0.2 float problems.
export const toCents = (v: number) => Math.round(v * 100);
