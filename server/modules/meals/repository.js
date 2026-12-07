import pool from "../../db.js";

export async function getRecentMealsForUser(userId) {
    const result = await pool.query(
        `SELECT * FROM meals
        WHERE user_id = $1
        and eaten_on > CURRENT_DATE - INTERVAL '14 days'
        ORDER BY eaten_on DESC`,
        [userId]
    );

    return result.rows;
}

export async function insertMeal({ id, userId, mealName, cuisine, eatenOn }) {
    await pool.query(
        `INSERT INTO meals (id, user_id, meal_name, cuisine, eaten_on)
        VALUES ($1, $2, $3, $4, $5)`,
        [id, userId, mealName, cuisine, eatenOn]
    );
}

export async function deleteMealForUser({ id, userId }) {
    const result = await pool.query(
        `DELETE FROM meals
        WHERE id = $1 AND user_id = $2`,
        [id, userId]
    );

    return result.rowCount;
}

export async function updateMealForUser({
    id,
    userId,
    location,
    mealName,
    cuisine,
    rating,
    eatenOn,
}) {
    const result = await pool.query(
        `UPDATE meals
        SET location = $1,
        meal_name = $2,
        cuisine = $3,
        rating = $4,
        eaten_on = $5
        WHERE id = $6 AND user_id = $7`,
        [location, mealName, cuisine, rating, eatenOn, id, userId]
    );

    return result.rowCount;
}
