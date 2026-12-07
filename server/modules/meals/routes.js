import express from "express";
import { requireUser } from "../../shared/middleware/auth.js";
import {
    createMeal,
    deleteMeal,
    listRecentMeals,
    updateMeal,
} from "./service.js";

const router = express.Router();

// GET /api/meals -> get recent meals for the user
router.get("/", requireUser, async (req, res) => {
    try {
        const userId = req.userId;

        const meals = await listRecentMeals(userId);
        res.json(meals);

    } catch (err) {
        console.error("Error fetching meals:", err);
        res.status(500).json({ error: "Error fetching meals" });
    }
});

// POST /api/meals -> add a new meal for the user
router.post("/", requireUser, async (req, res) => {
    try {
        const userId = req.userId;
        const { meal_name, cuisine, eaten_on } = req.body;
        const result = await createMeal(userId, {
            mealName: meal_name,
            cuisine,
            eatenOn: eaten_on,
            timeZone: req.get("X-Client-Time-Zone"),
        });

        if (result.validationError) {
            return res.status(400).json({ error: `Bad Request: ${result.validationError}` });
        }

        const { meal } = result;
        res.json({
            id: meal.id,
            meal_name: meal.mealName,
            cuisine: meal.cuisine,
            eaten_on: meal.eatenOn,
        });

    } catch (err) {
        console.error("Error adding meal:", err);
        res.status(500).json({ error: "Error adding meal" });
    }
});

// DELETE /api/meals/:id -> delete a meal by ID
router.delete("/:id", requireUser, async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;

        const deleted = await deleteMeal(userId, id);
        if (!deleted) {
            return res.status(404).json({ error: "Meal not found"});
        }

        res.json({ success: true });

    } catch (err) {
        console.error("Error deleting meal:", err);
        res.status(500).json({ error: "Error deleting meal" });
    }
});

// PUT /api/meals/:id -> update a meal by ID
router.put("/:id", requireUser, async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;
        const { location, meal_name, cuisine, rating, eaten_on } = req.body;
        const result = await updateMeal(userId, id, {
            location,
            mealName: meal_name,
            cuisine,
            rating,
            eatenOn: eaten_on,
        });

        if (result.validationError) {
            return res.status(400).json({ error: `Bad Request: ${result.validationError}` });
        }

        if (!result.updated) {
            return res.status(404).json({ error: "Meal not found"})
        }

        res.json({ success: true });

    } catch (err) {
        console.error("Error updating meal:", err);
        res.status(500).json({ error: "Error updating meal" });
    }
});

export default router;