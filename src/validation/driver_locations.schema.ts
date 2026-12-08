import { z } from "zod";
import { AT_LEAST_ONE, atLeastOneField, fk, latitude, longitude, timestamp } from "./common";

const FIVE_MINUTES = 5 * 60 * 1000;

const base = z
  .object({
    driver_id: fk,
    latitude,
    longitude,
    recorded_at: timestamp
      .refine((s) => Date.parse(s) <= Date.now() + FIVE_MINUTES, "recorded_at cannot be in the future")
      .optional(), // DB default now()
  })
  .strict();

export const createDriverLocationSchema = base;
export const updateDriverLocationSchema = base.partial().refine(atLeastOneField, AT_LEAST_ONE);

export type CreateDriverLocationInput = z.infer<typeof createDriverLocationSchema>;
export type UpdateDriverLocationInput = z.infer<typeof updateDriverLocationSchema>;
