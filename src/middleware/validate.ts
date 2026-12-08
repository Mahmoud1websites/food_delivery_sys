import type { NextFunction, Request, Response } from "express";
import { ZodError, type ZodIssue, type ZodTypeAny } from "zod";

interface Schemas {
  params?: ZodTypeAny;
  query?: ZodTypeAny;
  body?: ZodTypeAny;
}

/**
 * Validates req.params, req.query and req.body BEFORE the controller runs.
 *
 *   router.put("/:id", validate({ params: idParam, body: updateOrderSchema }), controller.update);
 *
 *  - Every source is checked and ALL problems are reported together (one 400 response, not one per call).
 *  - On success the request is replaced by the PARSED values: trimmed strings, numbers instead of "5",
 *    defaults applied (page=1, limit=10) and unknown keys removed/rejected.
 *  - On failure a ZodError is passed to next(); the central error handler (errors/normalizeError.ts)
 *    turns it into the standard 400 VALIDATION_ERROR response.
 */
export const validate = (schemas: Schemas) => (req: Request, _res: Response, next: NextFunction) => {
  const issues: ZodIssue[] = [];
  const parsed: { params?: unknown; query?: unknown; body?: unknown } = {};

  const run = (source: keyof Schemas, input: unknown) => {
    const schema = schemas[source];
    if (!schema) return;
    const result = schema.safeParse(input);
    if (result.success) parsed[source] = result.data;
    else issues.push(...result.error.issues);
  };

  run("params", req.params);
  run("query", req.query);
  run("body", req.body ?? {}); // body is undefined when no JSON was sent -> report missing FIELDS, not "Required"

  if (issues.length > 0) return next(new ZodError(issues));

  if (parsed.params !== undefined) req.params = parsed.params as Request["params"];
  if (parsed.body !== undefined) req.body = parsed.body;
  // In Express 5 req.query is a read-only getter, so plain assignment would throw. defineProperty works on 4 and 5.
  if (parsed.query !== undefined) {
    Object.defineProperty(req, "query", { value: parsed.query, writable: true, configurable: true, enumerable: true });
  }
  next();
};
