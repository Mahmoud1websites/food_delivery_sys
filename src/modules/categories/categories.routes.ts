import { createCrudRouter } from "../crud/crudFactory";
import { categorySchema } from "../../validation/categories.schema";

export default createCrudRouter({
  table: "categories",
  schema: categorySchema,
  searchColumns: ["name"],
  sortable: ["name", "restaurant_id"],
});