import { listConfigs } from "../db/listConfigs";
import { makeListQuery } from "./pagination.schema";

/** Query-string schemas for every "GET all" endpoint (pagination + search + sort + filters). */
export const usersListQuery = makeListQuery(listConfigs.users);
export const addressesListQuery = makeListQuery(listConfigs.addresses);
export const restaurantsListQuery = makeListQuery(listConfigs.restaurants);
export const categoriesListQuery = makeListQuery(listConfigs.categories);
export const menuItemsListQuery = makeListQuery(listConfigs.menu_items);
export const ordersListQuery = makeListQuery(listConfigs.orders);
export const orderItemsListQuery = makeListQuery(listConfigs.order_items);
export const paymentsListQuery = makeListQuery(listConfigs.payments);
export const deliveriesListQuery = makeListQuery(listConfigs.deliveries);
export const driverLocationsListQuery = makeListQuery(listConfigs.driver_locations);
