import { createCrudRouter } from "../crud/crudFactory";
import { menuItemSchema } from "../../validation/menu_items.schema";

export default createCrudRouter({
  table: "menu_items",
  schema: menuItemSchema,
  searchColumns: ["name", "description"],
  sortable: ["name", "price", "category_id", "is_available"],
});