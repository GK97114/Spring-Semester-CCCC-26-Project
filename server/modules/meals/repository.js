import pool from "../../db.js";

/**
 * Get the list of recent meals for the specified user.
 * @param {string} userId 
 * @returns {Promise<Array>} The list of recent meals for the user.
 */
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

/**
 * Get the meal history for recommendations for the specified user.
 * @param {string} userId The ID of the user for whom to fetch meal history.
 * @returns {Promise<Array>} The meal history for recommendations for the specified user.
 */
export async function getMealHistoryForRecommendations(userId) {
    const result = await pool.query(
        `SELECT meal_name, cuisine FROM meals
        WHERE user_id = $1
        AND eaten_on >= CURRENT_DATE - INTERVAL '14 days'`,
        [userId]
    );

    return result.rows;
}

/**
 * Get the list of popular cuisines excluding the specified user's meals.
 * @param {string} userId The ID of the user to exclude.
 * @returns {Promise<Array>} The list of popular cuisines excluding the specified user's meals.
 */
export async function getPopularCuisinesExcludingUser(userId) {
    const result = await pool.query(
        `SELECT cuisine, COUNT(*) as count FROM meals
        WHERE user_id != $1
        GROUP BY cuisine
        ORDER BY count DESC
        LIMIT 3`,
        [userId]
    );

    return result.rows;
}

/**
 * Get the list of popular meal names outside the specified cuisine.
 * @param {string} cuisine The cuisine to exclude.
 * @returns {Promise<Array>} The list of popular meal names outside the specified cuisine.
 */
export async function getPopularMealNamesOutsideCuisine(cuisine) {
    const result = await pool.query(
        `SELECT meal_name FROM meals
        WHERE cuisine != $1
        GROUP BY meal_name
        ORDER BY COUNT(*) DESC
        LIMIT 3`,
        [cuisine]
    );

    return result.rows;
}

/**
 * Insert a new meal for the specified user.
 * @param {string} id The ID of the meal.
 * @param {string} userId The ID of the user for whom the meal is being inserted.
 * @param {string} mealName The name of the meal.
 * @param {string} cuisine The cuisine of the meal.
 * @param {string} eatenOn The date the meal was eaten.
 */
export async function insertMeal({ id, userId, mealName, cuisine, eatenOn }) {
    await pool.query(
        `INSERT INTO meals (id, user_id, meal_name, cuisine, eaten_on)
        VALUES ($1, $2, $3, $4, $5)`,
        [id, userId, mealName, cuisine, eatenOn]
    );
}

/**
 * 
 * @param {string} id The ID of the meal to delete.
 * @param {string} userId The ID of the user for whom the meal is being deleted.
 * @returns {Promise<number>} The number of rows deleted.
 */
export async function deleteMealForUser({ id, userId }) {
    const result = await pool.query(
        `DELETE FROM meals
        WHERE id = $1 AND user_id = $2`,
        [id, userId]
    );

    return result.rowCount;
}

/**
 * Update a meal for the specified user.
 * @param {string} id The ID of the meal to update.
 * @param {string} userId The ID of the user for whom the meal is being updated.
 * @param {string} [location] The location of the meal (optional).
 * @param {string} mealName The name of the meal.
 * @param {string} cuisine The cuisine of the meal.
 * @param {number} [rating] The rating of the meal (optional).
 * @param {string} [eatenOn] The date the meal was eaten (optional).
 * @returns {Promise<number>} The number of rows updated.
 */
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
