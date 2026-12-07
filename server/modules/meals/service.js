import { v4 as uuidv4 } from "uuid";
import {
    deleteMealForUser,
    getMealHistoryForRecommendations as fetchMealHistoryForRecommendations,
    getPopularCuisinesExcludingUser as fetchPopularCuisinesExcludingUser,
    getPopularMealNamesOutsideCuisine as fetchPopularMealNamesOutsideCuisine,
    getRecentMealsForUser,
    insertMeal,
    updateMealForUser,
} from "./repository.js";
import { validateMealInput } from "./validMealsInput.js";

export function listRecentMeals(userId) {
    return getRecentMealsForUser(userId);
}

/**
 * Get recommendation history for a user.
 * @param {string} userId The ID of the user whose history is requested.
 * @returns {Promise<Array<{meal_name: string, cuisine: string}>>}
 */
export function getMealHistoryForRecommendations(userId) {
    return fetchMealHistoryForRecommendations(userId);
}

/**
 * Get popular cuisines from other users' meals.
 * @param {string} userId The ID of the user to exclude.
 * @returns {Promise<Array<{cuisine: string}>>}
 */
export function getPopularCuisinesExcludingUser(userId) {
    return fetchPopularCuisinesExcludingUser(userId);
}

/**
 * Get popular meal names outside the specified cuisine.
 * @param {string} cuisine The cuisine to exclude.
 * @returns {Promise<Array<{meal_name: string}>>}
 */
export function getPopularMealNamesOutsideCuisine(cuisine) {
    return fetchPopularMealNamesOutsideCuisine(cuisine);
}

/**
 * Create a new meal for the specified user.
 * @param {string} userId The ID of the user for whom the meal is being created.
 * @param {Object} param1 The meal details.
 * @param {string} param1.mealName The name of the meal.
 * @param {string} param1.cuisine The cuisine of the meal.
 * @param {string} [param1.eatenOn] The date the meal was eaten (optional).
 * @returns {Promise<Object>} The created meal object or a validation error.
 */
export async function createMeal(userId, { mealName, cuisine, eatenOn }) {
    const validationError = validateMealInput(mealName, cuisine);
    if (validationError) {
        return { validationError };
    }

    const id = uuidv4();
    const resolvedEatenOn = eatenOn || new Date().toISOString().split("T")[0];

    await insertMeal({
        id,
        userId,
        mealName,
        cuisine,
        eatenOn: resolvedEatenOn,
    });

    return {
        meal: {
            id,
            mealName,
            cuisine,
            eatenOn: resolvedEatenOn,
        },
    };
}

/**
 * Delete a meal for the specified user.
 * @param {string} userId The ID of the user for whom the meal is being deleted.
 * @param {string} id The ID of the meal to delete.
 * @returns {Promise<boolean>} True if the meal was deleted, false otherwise.
 */
export async function deleteMeal(userId, id) {
    const rowCount = await deleteMealForUser({ id, userId });
    return rowCount > 0;
}

/**
 * Update a meal for the specified user.
 * @param {string} userId The ID of the user for whom the meal is being updated.
 * @param {string} id The ID of the meal to update.
 * @param {Object} param2 The meal details to update.
 * @param {string} [param2.location] The location of the meal (optional).
 * @param {string} param2.mealName The name of the meal.
 * @param {string} param2.cuisine The cuisine of the meal.
 * @param {number} [param2.rating] The rating of the meal (optional).
 * @param {string} [param2.eatenOn] The date the meal was eaten (optional).
 * @returns {Promise<Object>} An object indicating whether the meal was updated or a validation error.
 */
export async function updateMeal(
    userId,
    id,
    { location, mealName, cuisine, rating, eatenOn }
) {
    const validationError = validateMealInput(mealName, cuisine);
    if (validationError) {
        return { validationError };
    }

    const rowCount = await updateMealForUser({
        id,
        userId,
        location: location || null,
        mealName,
        cuisine,
        rating: rating || null,
        eatenOn: eatenOn || null,
    });

    return { updated: rowCount > 0 };
}
