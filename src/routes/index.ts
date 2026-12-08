import { Router } from "express";
import restaurantsRoutes from "../modules/restaurants/restaurants.routes";
import categoriesRoutes from "../modules/categories/categories.routes";
import menuItemsRoutes from "../modules/menu_items/menu_items.routes";

const router = Router();

router.use("/restaurants", restaurantsRoutes);
router.use("/categories", categoriesRoutes);
router.use("/menu-items", menuItemsRoutes);

export default router;