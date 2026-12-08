import { z } from "zod";

/* ---------------------------------------------------------------------
 * Query-string values always arrive as STRINGS (or arrays of strings when a key is repeated:
 * ?page=1&page=2). These helpers validate them strictly and convert them to the right type.
 * Every helper returns an OPTIONAL value, so a missing / empty parameter simply means "no filter".
 * --------------------------------------------------------------------- */

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const single = (name: string, what: string) => ({
  required_error: `${name} is required`,
  invalid_type_error: `${name} must be a single ${what} (do not repeat the parameter)`,
});

/** Positive whole number, e.g. ?customer_id=5 */
export const qInt = (name: string, min = 1, max = Number.MAX_SAFE_INTEGER) =>
  z.preprocess(
    emptyToUndefined,
    z
      .string(single(name, "whole number"))
      .trim()
      .regex(/^\d+$/, `${name} must be a whole number`)
      .transform(Number)
      .pipe(
        z
          .number()
          .min(min, `${name} must be at least ${min}`)
          .max(max, `${name} must be at most ${max}`),
      )
      .optional(),
  );

/** Decimal with at most 2 places, e.g. ?minTotal=12.50 */
export const qMoney = (name: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .string(single(name, "number"))
      .trim()
      .regex(/^\d{1,8}(\.\d{1,2})?$/, `${name} must be a positive number with at most 2 decimals`)
      .transform(Number)
      .optional(),
  );

/** true / false, e.g. ?is_open=true  (NOT z.coerce.boolean(): it turns the string "false" into true) */
export const qBool = (name: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .enum(["true", "false"], { errorMap: () => ({ message: `${name} must be true or false` }) })
      .transform((v) => v === "true")
      .optional(),
  );

/** One of a fixed list, e.g. ?status=pending */
export const qEnum = <T extends readonly [string, ...string[]]>(name: string, values: T) =>
  z.preprocess(
    emptyToUndefined,
    z.enum(values, { errorMap: () => ({ message: `${name} must be one of: ${values.join(", ")}` }) }).optional(),
  );

/** Free text filter, e.g. ?city=bei */
export const qText = (name: string, max = 100) =>
  z.preprocess(
    emptyToUndefined,
    z
      .string(single(name, "text"))
      .trim()
      .min(1)
      .max(max, `${name} must be at most ${max} characters`)
      .optional(),
  );

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const isRealDate = (s: string) => !Number.isNaN(Date.parse(s)) && (!DATE_ONLY.test(s) || new Date(s).toISOString().startsWith(s));

const dateParam = (name: string, boundary: "start" | "end") =>
  z.preprocess(
    emptyToUndefined,
    z
      .string(single(name, "date"))
      .trim()
      .refine(
        (s) => (DATE_ONLY.test(s) || /^\d{4}-\d{2}-\d{2}T.+(Z|[+-]\d{2}:\d{2})$/.test(s)) && isRealDate(s),
        `${name} must be a valid date (YYYY-MM-DD) or ISO 8601 date-time`,
      )
      // A bare date means the whole day: "from" starts at 00:00:00, "to" ends at 23:59:59.999 (UTC)
      .transform((s) => (DATE_ONLY.test(s) ? `${s}T${boundary === "start" ? "00:00:00.000" : "23:59:59.999"}Z` : s))
      .optional(),
  );

export const qDateFrom = (name: string) => dateParam(name, "start");
export const qDateTo = (name: string) => dateParam(name, "end");
