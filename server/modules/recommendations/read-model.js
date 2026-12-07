import {
    getMealHistoryForRecommendations,
    getPopularCuisinesExcludingUser,
    getPopularMealNamesOutsideCuisine,
} from "../meals/index.js";

/**
 * Load the minimal meal-history and popularity data required by recommendations.
 * @param {string} userId The ID of the user to generate recommendations for.
 * @returns {Promise<{
 *   recentMeals: Array<{mealName: string, cuisine: string}>,
 *   popularCuisines: string[],
 *   popularMealNames: string[]
 * }>}
 */
export async function getRecommendationReadModel(userId) {
    const historyRows = await getMealHistoryForRecommendations(userId);
    const recentMeals = historyRows.map(({ meal_name, cuisine }) => ({
        mealName: meal_name,
        cuisine,
    }));
    const readModel = {
        recentMeals,
        popularCuisines: [],
        popularMealNames: [],
    };

    if (recentMeals.length < 5) {
        const popularCuisines = await getPopularCuisinesExcludingUser(userId);
        readModel.popularCuisines = popularCuisines.map(({ cuisine }) => cuisine);
    } else if (new Set(recentMeals.map(({ cuisine }) => cuisine)).size === 1) {
        const cuisine = recentMeals[0].cuisine;
        const popularMeals = await getPopularMealNamesOutsideCuisine(cuisine);
        readModel.popularMealNames = popularMeals.map(({ meal_name }) => meal_name);
    }

    return readModel;
}
