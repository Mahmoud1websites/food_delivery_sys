import { createCrudRouter } from "../crud/crudFactory";
import { restaurantSchema } from "../../validation/restaurants.schema";

export default createCrudRouter({
  table: "restaurants",
  schema: restaurantSchema,
  searchColumns: ["name", "phone"],
  sortable: ["name", "delivery_fee", "is_open"],
});