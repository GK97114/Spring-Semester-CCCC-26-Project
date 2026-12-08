import pool from "../../db.js";
import { DOMAIN_EVENTS } from "../../shared/events/domain-event-bus.js";
import { appendOutboxEvent } from "../../shared/events/outbox-repository.js";
import { withTransaction } from "../../shared/database/with-transaction.js";

const RECENT_MEAL_WINDOW_PREDICATE =
    "eaten_on > CURRENT_DATE - INTERVAL '14 days'";

/**
 * Get the list of recent meals for the specified user.
 * @param {string} userId 
 * @returns {Promise<Array>} The list of recent meals for the user.
 */
export async function getRecentMealsForUser(userId) {
    const result = await pool.query(
        `SELECT * FROM meals
        WHERE user_id = $1
        AND ${RECENT_MEAL_WINDOW_PREDICATE}
        ORDER BY eaten_on DESC`,
        [userId]
    );

    return result.rows;
}

/**
 * Get recent meal names and cuisines used to generate recommendations.
 * @param {string} userId The ID of the user whose history is requested.
 * @returns {Promise<Array<{meal_name: string, cuisine: string}>>}
 */
export async function getMealHistoryForRecommendations(userId) {
    const result = await pool.query(
        `SELECT meal_name, cuisine FROM meals
        WHERE user_id = $1
        AND ${RECENT_MEAL_WINDOW_PREDICATE}`,
        [userId]
    );

    return result.rows;
}

/**
 * Get the most popular cuisines from meals belonging to other users.
 * @param {string} userId The ID of the user to exclude.
 * @returns {Promise<Array<{cuisine: string}>>}
 */
export async function getPopularCuisinesExcludingUser(userId) {
    const result = await pool.query(
        `SELECT cuisine FROM meals
        WHERE user_id != $1
        GROUP BY cuisine
        ORDER BY COUNT(*) DESC
        LIMIT 3`,
        [userId]
    );

    return result.rows;
}

/**
 * Get popular cuisines from other users, excluding the user's recent cuisine.
 * @param {string} userId The ID of the user to exclude.
 * @param {string|null} cuisine The cuisine to exclude.
 * @returns {Promise<Array<{cuisine: string}>>}
 */
export async function getPopularCuisinesOutsideUserCuisine(userId, cuisine) {
    const result = await pool.query(
        `SELECT MIN(BTRIM(cuisine)) AS cuisine FROM meals
        WHERE user_id <> $1
        AND cuisine IS NOT NULL
        AND BTRIM(cuisine) <> ''
        AND ($2::text IS NULL OR LOWER(BTRIM(cuisine)) <> LOWER(BTRIM($2::text)))
        GROUP BY LOWER(BTRIM(cuisine))
        ORDER BY COUNT(*) DESC, LOWER(BTRIM(cuisine)) ASC
        LIMIT 3`,
        [userId, cuisine]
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
    await withTransaction(pool, async client => {
        await client.query(
            `INSERT INTO meals (id, user_id, meal_name, cuisine, eaten_on)
            VALUES ($1, $2, $3, $4, $5)`,
            [id, userId, mealName, cuisine, eatenOn]
        );
        await appendOutboxEvent(client, DOMAIN_EVENTS.MEAL_CREATED, {
            userId,
            mealId: id,
        });
    });
}

/**
 * 
 * @param {string} id The ID of the meal to delete.
 * @param {string} userId The ID of the user for whom the meal is being deleted.
 * @returns {Promise<number>} The number of rows deleted.
 */
export async function deleteMealForUser({ id, userId }) {
    return withTransaction(pool, async client => {
        const result = await client.query(
            `DELETE FROM meals
            WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        if (result.rowCount > 0) {
            await appendOutboxEvent(client, DOMAIN_EVENTS.MEAL_DELETED, {
                userId,
                mealId: id,
            });
        }

        return result.rowCount;
    });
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
    return withTransaction(pool, async client => {
        const result = await client.query(
            `UPDATE meals
            SET location = $1,
            meal_name = $2,
            cuisine = $3,
            rating = $4,
            eaten_on = $5
            WHERE id = $6 AND user_id = $7`,
            [location, mealName, cuisine, rating, eatenOn, id, userId]
        );

        if (result.rowCount > 0) {
            await appendOutboxEvent(client, DOMAIN_EVENTS.MEAL_UPDATED, {
                userId,
                mealId: id,
            });
        }

        return result.rowCount;
    });
}
