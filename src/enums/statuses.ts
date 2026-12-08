/**
 * Allowed values for every "status-like" column.
 * These lists MUST match the CHECK constraints in src/supabase/02_hardening.sql.
 * They are the single source of truth for the Zod schemas and the list filters.
 */
export const USER_ROLES = ["customer", "driver", "admin"] as const;
export const ORDER_STATUS = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"] as const;
export const ORDER_ITEM_STATUS = ["pending", "preparing", "ready"] as const;
export const PAYMENT_STATUS = ["pending", "paid", "failed", "refunded"] as const;
export const PAYMENT_METHOD = ["cash", "card"] as const;
export const DELIVERY_STATUS = ["unassigned", "assigned", "picked_up", "delivered", "cancelled"] as const;

export type UserRoleValue = (typeof USER_ROLES)[number];
export type OrderStatus = (typeof ORDER_STATUS)[number];
export type PaymentStatus = (typeof PAYMENT_STATUS)[number];
export type PaymentMethod = (typeof PAYMENT_METHOD)[number];
export type DeliveryStatus = (typeof DELIVERY_STATUS)[number];
