import {
    getMealHistoryForRecommendations,
    getPopularCuisinesExcludingUser,
    getPopularCuisinesOutsideUserCuisine,
} from "../meals/index.js";
import snapshotStore from "./snapshot-store.js";

const SNAPSHOT_SCHEMA_VERSION = 2;
const MAX_SNAPSHOT_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Load the minimal meal-history and popularity data required by recommendations.
 * @param {string} userId The ID of the user to generate recommendations for.
 * @returns {Promise<{
 *   recentMeals: Array<{mealName: string, cuisine: string|null}>,
 *   popularCuisines: string[]
 * }>}
 */
export async function getRecommendationReadModel(userId) {
    let readModel;

    try {
        readModel = await loadRecommendationReadModelFromDatabase(userId);
    } catch (databaseError) {
        let snapshot;
        try {
            snapshot = await snapshotStore.get(userId);
        } catch (snapshotError) {
            console.error("Failed to read recommendation snapshot:", snapshotError);
            throw databaseError;
        }

        if (isUsableSnapshot(snapshot)) {
            console.warn("Serving a stale recommendation snapshot because the database is unavailable.");
            return normalizeSnapshotReadModel(snapshot);
        }

        throw databaseError;
    }

    const snapshot = {
        schemaVersion: SNAPSHOT_SCHEMA_VERSION,
        generatedAt: new Date().toISOString(),
        readModel,
    };

    try {
        await snapshotStore.set(userId, snapshot);
    } catch (snapshotError) {
        console.error("Failed to persist recommendation snapshot:", snapshotError);
    }

    return readModel;
}

/**
 * Load recommendation inputs from the Meals module.
 * @param {string} userId The ID of the user whose recommendation inputs are requested.
 * @returns {Promise<{recentMeals: Array<{mealName: string, cuisine: string|null}>, popularCuisines: string[]}>}
 */
async function loadRecommendationReadModelFromDatabase(userId) {
    const historyRows = await getMealHistoryForRecommendations(userId);
    const recentMeals = historyRows.map(({ meal_name, cuisine }) => ({
        mealName: meal_name,
        cuisine,
    }));
    const readModel = {
        recentMeals,
        popularCuisines: [],
    };

    if (recentMeals.length < 5) {
        const popularCuisines = await getPopularCuisinesExcludingUser(userId);
        readModel.popularCuisines = popularCuisines.map(({ cuisine }) => cuisine);
    } else if (new Set(recentMeals.map(({ cuisine }) => cuisine)).size === 1) {
        const cuisine = recentMeals[0].cuisine;
        const popularCuisines = await getPopularCuisinesOutsideUserCuisine(
            userId,
            cuisine
        );
        readModel.popularCuisines = popularCuisines.map(({ cuisine }) => cuisine);
    }

    return readModel;
}

/**
 * Check that a stored snapshot has the expected shape and is no more than 24 hours old.
 * @param {Object|null} snapshot The stored snapshot to validate.
 * @returns {boolean}
 */
function isUsableSnapshot(snapshot) {
    if (
        !snapshot ||
        ![1, SNAPSHOT_SCHEMA_VERSION].includes(snapshot.schemaVersion) ||
        typeof snapshot.generatedAt !== "string"
    ) {
        return false;
    }

    const ageMs = Date.now() - Date.parse(snapshot.generatedAt);
    if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > MAX_SNAPSHOT_AGE_MS) {
        return false;
    }

    const { readModel } = snapshot;
    return Boolean(
        readModel &&
        Array.isArray(readModel.recentMeals) &&
        readModel.recentMeals.every(meal =>
            meal &&
            typeof meal.mealName === "string" &&
            (typeof meal.cuisine === "string" || meal.cuisine === null)
        ) &&
        Array.isArray(readModel.popularCuisines) &&
        readModel.popularCuisines.every(cuisine => typeof cuisine === "string") &&
        (
            snapshot.schemaVersion !== 1 ||
            (
                Array.isArray(readModel.popularMealNames) &&
                readModel.popularMealNames.every(mealName => typeof mealName === "string")
            )
        )
    );
}

/**
 * Drop obsolete meal-name recommendations from a stored read-model snapshot.
 * @param {Object} snapshot The validated snapshot to normalize.
 * @returns {{recentMeals: Array<{mealName: string, cuisine: string|null}>, popularCuisines: string[]}}
 */
function normalizeSnapshotReadModel(snapshot) {
    const { recentMeals, popularCuisines } = snapshot.readModel;
    return { recentMeals, popularCuisines };
}
