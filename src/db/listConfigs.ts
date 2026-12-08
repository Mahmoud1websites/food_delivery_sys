import { DELIVERY_STATUS, ORDER_ITEM_STATUS, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, USER_ROLES } from "../enums/statuses";
import type { ListConfig } from "../types/pagination";
import { qBool, qDateFrom, qDateTo, qEnum, qInt, qMoney, qText } from "../validation/query.helpers";

/**
 * One ListConfig per entity. It is the ONLY place that decides which columns can be
 * searched, sorted and filtered, so the client can never inject a column or table name into SQL.
 * (All VALUES are still sent as $1, $2... parameters.)
 *
 * Example request built from the "orders" config:
 *   GET /api/orders?page=2&limit=5&status=pending&minTotal=10&from=2026-12-01&sortBy=total_amount&order=desc
 */
export const listConfigs = {
  users: {
    name: "users",
    table: "users",
    select: ["id", "full_name", "phone", "email", "role"], // password_hash is NEVER selected
    searchColumns: ["full_name", "email", "phone"],
    sortable: ["id", "full_name", "email", "role"],
    defaultSort: { column: "id", order: "asc" },
    filters: {
      role: { column: "role", op: "eq", schema: qEnum("role", USER_ROLES) },
    },
  },

  addresses: {
    name: "addresses",
    table: "addresses",
    select: ["id", "user_id", "city", "street"],
    searchColumns: ["city", "street"],
    sortable: ["id", "city", "street", "user_id"],
    defaultSort: { column: "id", order: "asc" },
    filters: {
      user_id: { column: "user_id", op: "eq", schema: qInt("user_id") },
      city: { column: "city", op: "contains", schema: qText("city", 80) },
    },
    scopable: ["user_id"],
  },

  restaurants: {
    name: "restaurants",
    table: "restaurants",
    select: ["id", "name", "description", "phone", "delivery_fee", "is_open"],
    searchColumns: ["name", "description", "phone"],
    sortable: ["id", "name", "delivery_fee", "is_open"],
    defaultSort: { column: "id", order: "asc" },
    filters: {
      is_open: { column: "is_open", op: "eq", schema: qBool("is_open") },
      minDeliveryFee: { column: "delivery_fee", op: "gte", schema: qMoney("minDeliveryFee") },
      maxDeliveryFee: { column: "delivery_fee", op: "lte", schema: qMoney("maxDeliveryFee") },
    },
    rangePairs: [["minDeliveryFee", "maxDeliveryFee"]],
  },

  categories: {
    name: "categories",
    table: "categories",
    select: ["id", "restaurant_id", "name"],
    searchColumns: ["name"],
    sortable: ["id", "name", "restaurant_id"],
    defaultSort: { column: "id", order: "asc" },
    filters: {
      restaurant_id: { column: "restaurant_id", op: "eq", schema: qInt("restaurant_id") },
    },
  },

  menu_items: {
    name: "menu items",
    table: "menu_items",
    select: ["id", "category_id", "name", "description", "price", "image_url", "is_available"],
    searchColumns: ["name", "description"],
    sortable: ["id", "name", "price", "category_id", "is_available"],
    defaultSort: { column: "id", order: "asc" },
    filters: {
      category_id: { column: "category_id", op: "eq", schema: qInt("category_id") },
      is_available: { column: "is_available", op: "eq", schema: qBool("is_available") },
      minPrice: { column: "price", op: "gte", schema: qMoney("minPrice") },
      maxPrice: { column: "price", op: "lte", schema: qMoney("maxPrice") },
    },
    rangePairs: [["minPrice", "maxPrice"]],
  },

  orders: {
    name: "orders",
    table: "orders",
    select: ["id", "customer_id", "restaurant_id", "address_id", "status", "subtotal", "delivery_fee", "total_amount", "created_at"],
    searchColumns: ["status"],
    sortable: ["id", "created_at", "total_amount", "status", "customer_id", "restaurant_id"],
    defaultSort: { column: "created_at", order: "desc" }, // newest first
    filters: {
      status: { column: "status", op: "eq", schema: qEnum("status", ORDER_STATUS) },
      customer_id: { column: "customer_id", op: "eq", schema: qInt("customer_id") },
      restaurant_id: { column: "restaurant_id", op: "eq", schema: qInt("restaurant_id") },
      minTotal: { column: "total_amount", op: "gte", schema: qMoney("minTotal") },
      maxTotal: { column: "total_amount", op: "lte", schema: qMoney("maxTotal") },
      from: { column: "created_at", op: "gte", schema: qDateFrom("from") },
      to: { column: "created_at", op: "lte", schema: qDateTo("to") },
    },
    rangePairs: [
      ["minTotal", "maxTotal"],
      ["from", "to"],
    ],
    scopable: ["customer_id", "restaurant_id"],
  },

  order_items: {
    name: "order items",
    table: "order_items",
    select: ["id", "order_id", "menu_item_id", "quantity", "unit_price", "status"],
    searchColumns: ["status"],
    sortable: ["id", "order_id", "menu_item_id", "quantity", "unit_price"],
    defaultSort: { column: "id", order: "asc" },
    filters: {
      order_id: { column: "order_id", op: "eq", schema: qInt("order_id") },
      menu_item_id: { column: "menu_item_id", op: "eq", schema: qInt("menu_item_id") },
      status: { column: "status", op: "eq", schema: qEnum("status", ORDER_ITEM_STATUS) },
    },
  },

  payments: {
    name: "payments",
    table: "payments",
    select: ["id", "order_id", "method", "status", "amount", "paid_at"],
    searchColumns: ["method", "status"],
    sortable: ["id", "amount", "paid_at", "status", "order_id"],
    defaultSort: { column: "id", order: "asc" },
    filters: {
      order_id: { column: "order_id", op: "eq", schema: qInt("order_id") },
      status: { column: "status", op: "eq", schema: qEnum("status", PAYMENT_STATUS) },
      method: { column: "method", op: "eq", schema: qEnum("method", PAYMENT_METHOD) },
      minAmount: { column: "amount", op: "gte", schema: qMoney("minAmount") },
      maxAmount: { column: "amount", op: "lte", schema: qMoney("maxAmount") },
      paidFrom: { column: "paid_at", op: "gte", schema: qDateFrom("paidFrom") },
      paidTo: { column: "paid_at", op: "lte", schema: qDateTo("paidTo") },
    },
    rangePairs: [
      ["minAmount", "maxAmount"],
      ["paidFrom", "paidTo"],
    ],
  },

  deliveries: {
    name: "deliveries",
    table: "deliveries",
    select: ["id", "order_id", "driver_id", "status", "assigned_at", "picked_up_at", "delivered_at", "driver_fee"],
    searchColumns: ["status"],
    sortable: ["id", "status", "assigned_at", "delivered_at", "driver_fee", "order_id"],
    defaultSort: { column: "id", order: "asc" },
    filters: {
      order_id: { column: "order_id", op: "eq", schema: qInt("order_id") },
      driver_id: { column: "driver_id", op: "eq", schema: qInt("driver_id") },
      status: { column: "status", op: "eq", schema: qEnum("status", DELIVERY_STATUS) },
    },
    scopable: ["driver_id"],
  },

  driver_locations: {
    name: "driver locations",
    table: "driver_locations",
    select: ["id", "driver_id", "latitude", "longitude", "recorded_at"],
    searchColumns: [],
    sortable: ["id", "recorded_at", "driver_id"],
    defaultSort: { column: "recorded_at", order: "desc" },
    filters: {
      driver_id: { column: "driver_id", op: "eq", schema: qInt("driver_id") },
      from: { column: "recorded_at", op: "gte", schema: qDateFrom("from") },
      to: { column: "recorded_at", op: "lte", schema: qDateTo("to") },
    },
    rangePairs: [["from", "to"]],
    scopable: ["driver_id"],
  },
} as const satisfies Record<string, ListConfig>;

export type ListConfigName = keyof typeof listConfigs;
