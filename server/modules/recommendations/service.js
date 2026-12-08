import { CUISINES_MASTER_LIST } from "./cuisinesMasterList.js";
import { getRecommendationReadModel } from "./read-model.js";
import { recommendationCache } from "./cache.js";
import { explainRecommendations as explainRecommendationReasons } from "./explainer.js";

/**
 * Generate recommendations for a user from the Recommendations read model.
 * @param {string} userId The ID of the user to generate recommendations for.
 * @returns {Promise<Array<{cuisine: string, reason: string}>>}
 */
export async function getRecommendations(userId) {
    const cachedRecommendations = recommendationCache.get(userId);
    if (cachedRecommendations !== undefined) {
        return cachedRecommendations;
    }

    const generatedRecommendations = await generateRecommendations(userId);
    const recommendations = await explainRecommendationReasons(generatedRecommendations);
    recommendationCache.set(userId, recommendations);
    return recommendations;
}

async function generateRecommendations(userId) {
    const { recentMeals, popularCuisines } = await getRecommendationReadModel(userId);

    const uniqueCuisines = new Set(recentMeals.map(meal => meal.cuisine));
    const notEnoughMeals = recentMeals.length < 5;

    if (notEnoughMeals) {
        if (popularCuisines.length === 0) {
            const fallback = Object.values(CUISINES_MASTER_LIST).slice(0, 3);
            return fallback.map(cuisine => ({
                cuisine,
                reason: "A popular cuisine to try!",
            }));
        }

        return popularCuisines.map(cuisine => ({
            cuisine,
            reason: "Trending with other users!",
        }));
    }

    if (uniqueCuisines.size === 1) {
        const userCuisine = recentMeals[0].cuisine;
        const alternativeCuisines = popularCuisines.length > 0
            ? popularCuisines
            : Object.values(CUISINES_MASTER_LIST).filter(cuisine =>
                cuisine.toLowerCase() !== (userCuisine || "").trim().toLowerCase()
            ).slice(0, 3);
        const reason = popularCuisines.length > 0
            ? "Popular with other users outside your recent cuisine."
            : "A different cuisine to try!";

        return alternativeCuisines.map(cuisine => ({ cuisine, reason }));
    }

    const cuisineCounts = {};
    recentMeals.forEach(meal => {
        const cuisine = (meal.cuisine || "other").toLowerCase().trim();
        cuisineCounts[cuisine] = (cuisineCounts[cuisine] || 0) + 1;
    });

    const validCuisineCounts = {};
    const validCuisines = new Set(
        Object.values(CUISINES_MASTER_LIST).map(cuisine => cuisine.toLowerCase())
    );

    for (const cuisine in cuisineCounts) {
        if (validCuisines.has(cuisine)) {
            validCuisineCounts[cuisine] = cuisineCounts[cuisine];
        } else {
            validCuisineCounts.other =
                (validCuisineCounts.other || 0) + cuisineCounts[cuisine];
        }
    }

    Object.values(CUISINES_MASTER_LIST).forEach(cuisine => {
        const cuisineKey = cuisine.toLowerCase();
        if (!validCuisineCounts[cuisineKey]) {
            validCuisineCounts[cuisineKey] = 0;
        }
    });

    const counts = Object.values(validCuisineCounts);
    const maxCount = counts.length > 0 ? Math.max(...counts) : 0;
    const weightedCuisines = Object.entries(validCuisineCounts).map(
        ([cuisine, count]) => ({
            cuisine,
            weight: maxCount - count,
        })
    );
    const sortedCuisines = weightedCuisines.sort(
        (a, b) => b.weight - a.weight
    );

    return sortedCuisines
        .filter(item => item.cuisine !== "other")
        .slice(0, 3)
        .map(({ cuisine }) => {
            const count = validCuisineCounts[cuisine];
            let reason;

            if (count === 0) {
                reason = "You haven't tried this cuisine yet, give it a try!";
            } else if (count === 1) {
                reason = "You've only had this cuisine recently";
            } else {
                reason = "You've had this cuisine less than the others";
            }

            return { cuisine, reason };
        });
}
