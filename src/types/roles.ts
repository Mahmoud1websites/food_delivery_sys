export const ROLES = ["customer", "driver", "admin"] as const;
export type Role = (typeof ROLES)[number];