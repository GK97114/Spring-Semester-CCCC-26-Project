import express from "express";
import pool from "../../db.js";
import { v4 as uuidv4 } from "uuid";
import { requireUser } from "../../shared/middleware/auth.js";
import { validateMealInput } from "./validMealsInput.js";

const router = express.Router();

// GET /api/meals -> get recent meals for the user
router.get("/", requireUser, async (req, res) => {
    try {
        const userId = req.userId;

        const result = await pool.query(
            `SELECT * FROM meals
            WHERE user_id = $1
            and eaten_on > CURRENT_DATE - INTERVAL '14 days'
            ORDER BY eaten_on DESC`,
            [userId]
        );

        res.json(result.rows);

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

        // Validate required fields
        const error = validateMealInput(meal_name, cuisine);
        if (error) {
            return res.status(400).json({ error: `Bad Request: ${error}` });
        }

        // Generate a new UUID for the meal
        const mealId = uuidv4();

        const resolvedEatenOn = eaten_on || new Date().toISOString().split("T")[0];

        await pool.query(
            `INSERT INTO meals (id, user_id, meal_name, cuisine, eaten_on)
            VALUES ($1, $2, $3, $4, $5)`,
            [mealId, userId, meal_name, cuisine, resolvedEatenOn]
        );

        res.json({ id: mealId, meal_name, cuisine, eaten_on: resolvedEatenOn });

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

        const result = await pool.query(
            `DELETE FROM meals
            WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        if (result.rowCount === 0) {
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

        // Validate required fields
        const error = validateMealInput(meal_name, cuisine);
        if (error) {
            return res.status(400).json({ error: `Bad Request: ${error}` });
        }

        const result = await pool.query(
            `UPDATE meals
            SET location = $1,
            meal_name = $2,
            cuisine = $3,
            rating = $4,
            eaten_on = $5
            WHERE id = $6 AND user_id = $7`,
            [location || null, meal_name, cuisine, rating || null, eaten_on || null, id, userId]
        );

        if(result.rowCount === 0) {
            return res.status(404).json({ error: "Meal not found"})
        }

        res.json({ success: true });

    } catch (err) {
        console.error("Error updating meal:", err);
        res.status(500).json({ error: "Error updating meal" });
    }
});

export default router;