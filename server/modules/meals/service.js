import { v4 as uuidv4 } from "uuid";
import {
    deleteMealForUser,
    getMealHistoryForRecommendations as fetchMealHistoryForRecommendations,
    getPopularCuisinesExcludingUser as fetchPopularCuisinesExcludingUser,
    getPopularCuisinesOutsideUserCuisine as fetchPopularCuisinesOutsideUserCuisine,
    getRecentMealsForUser,
    insertMeal,
    updateMealForUser,
} from "./repository.js";
import { validateMealInput } from "./validMealsInput.js";
import {
    DOMAIN_EVENTS,
    publishDomainEvent,
} from "../../shared/events/domain-event-bus.js";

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
 * Get popular cuisines from other users, excluding the user's recent cuisine.
 * @param {string} userId The ID of the user to exclude.
 * @param {string|null} cuisine The cuisine to exclude.
 * @returns {Promise<Array<{cuisine: string}>>}
 */
export function getPopularCuisinesOutsideUserCuisine(userId, cuisine) {
    return fetchPopularCuisinesOutsideUserCuisine(userId, cuisine);
}

/**
 * Get today's calendar date in the client's time zone, defaulting to UTC when absent.
 * @param {string|undefined} timeZone The client's IANA time-zone identifier.
 * @returns {string|null} The date in YYYY-MM-DD format, or null for an invalid time zone.
 */
function getCurrentDateInTimeZone(timeZone) {
    let dateParts;
    try {
        dateParts = new Intl.DateTimeFormat("en-US", {
            timeZone: timeZone || "UTC",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).formatToParts(new Date());
    } catch (error) {
        if (error instanceof RangeError) {
            return null;
        }
        throw error;
    }

    const dateValues = Object.fromEntries(
        dateParts
            .filter(({ type }) => ["year", "month", "day"].includes(type))
            .map(({ type, value }) => [type, value])
    );

    return `${dateValues.year}-${dateValues.month}-${dateValues.day}`;
}

/**
 * Create a new meal for the specified user.
 * @param {string} userId The ID of the user for whom the meal is being created.
 * @param {Object} param1 The meal details.
 * @param {string} param1.mealName The name of the meal.
 * @param {string} param1.cuisine The cuisine of the meal.
 * @param {string} [param1.eatenOn] The date the meal was eaten (optional).
 * @param {string} [param1.timeZone] The client's IANA time zone for default dates.
 * @returns {Promise<Object>} The created meal object or a validation error.
 */
export async function createMeal(userId, { mealName, cuisine, eatenOn, timeZone }) {
    const validationError = validateMealInput(mealName, cuisine);
    if (validationError) {
        return { validationError };
    }

    const id = uuidv4();
    const resolvedEatenOn = eatenOn || getCurrentDateInTimeZone(timeZone);
    if (resolvedEatenOn === null) {
        return { validationError: "Invalid client time zone" };
    }

    await insertMeal({
        id,
        userId,
        mealName,
        cuisine,
        eatenOn: resolvedEatenOn,
    });

    publishDomainEvent(DOMAIN_EVENTS.MEAL_CREATED, { userId, mealId: id });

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
    if (rowCount > 0) {
        publishDomainEvent(DOMAIN_EVENTS.MEAL_DELETED, { userId, mealId: id });
    }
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

    if (rowCount > 0) {
        publishDomainEvent(DOMAIN_EVENTS.MEAL_UPDATED, { userId, mealId: id });
    }

    return { updated: rowCount > 0 };
}
