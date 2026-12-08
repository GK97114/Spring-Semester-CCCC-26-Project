import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../modules/recommendations/read-model.js", () => ({
    getRecommendationReadModel: vi.fn(),
}));

import { getRecommendationReadModel } from "../../modules/recommendations/read-model.js";
import { getRecommendations } from "../../modules/recommendations/service.js";
import { recommendationCache } from "../../modules/recommendations/cache.js";

beforeEach(() => {
    vi.clearAllMocks();
    recommendationCache.clear();
    vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "");
    vi.stubEnv("RECOMMENDATION_EXPLAINER_API_KEY", "");
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("recommendations service", () => {
    it("uses popular cuisines for a user with fewer than five meals", async () => {
        getRecommendationReadModel.mockResolvedValue({
            recentMeals: [{ mealName: "Pizza", cuisine: "Italian" }],
            popularCuisines: ["Thai", "Indian"],
        });

        await expect(getRecommendations("user-1")).resolves.toEqual([
            { cuisine: "Thai", reason: "Trending with other users!" },
            { cuisine: "Indian", reason: "Trending with other users!" },
        ]);
        expect(getRecommendationReadModel).toHaveBeenCalledWith("user-1");
    });

    it("uses the master list when there are not enough meals or popular cuisines", async () => {
        getRecommendationReadModel.mockResolvedValue({
            recentMeals: [],
            popularCuisines: [],
        });

        await expect(getRecommendations("user-1")).resolves.toEqual([
            { cuisine: "American", reason: "A popular cuisine to try!" },
            { cuisine: "Barbeque", reason: "A popular cuisine to try!" },
            { cuisine: "Chinese", reason: "A popular cuisine to try!" },
        ]);
    });

    it("returns popular alternative cuisines when all recent meals share one cuisine", async () => {
        getRecommendationReadModel.mockResolvedValue({
            recentMeals: Array.from({ length: 5 }, (_, index) => ({
                mealName: `Meal ${index + 1}`,
                cuisine: "Italian",
            })),
            popularCuisines: ["Thai", "Sushi"],
        });

        await expect(getRecommendations("user-1")).resolves.toEqual([
            {
                cuisine: "Thai",
                reason: "Popular with other users outside your recent cuisine.",
            },
            {
                cuisine: "Sushi",
                reason: "Popular with other users outside your recent cuisine.",
            },
        ]);
    });

    it("falls back to cuisines other than the user's recent cuisine when no popularity data exists", async () => {
        getRecommendationReadModel.mockResolvedValue({
            recentMeals: Array.from({ length: 5 }, (_, index) => ({
                mealName: `Meal ${index + 1}`,
                cuisine: "Italian",
            })),
            popularCuisines: [],
        });

        const recommendations = await getRecommendations("user-1");

        expect(recommendations).toHaveLength(3);
        expect(recommendations.every(item => item.cuisine !== "italian")).toBe(true);
        expect(recommendations.every(item => item.reason === "A different cuisine to try!")).toBe(true);
    });

    it("weights varied meal history and returns cuisine recommendations with reasons", async () => {
        getRecommendationReadModel.mockResolvedValue({
            recentMeals: [
                { mealName: "Pizza", cuisine: "Italian" },
                { mealName: "Pasta", cuisine: "Italian" },
                { mealName: "Tacos", cuisine: "Mexican" },
                { mealName: "Sushi", cuisine: "Japanese" },
                { mealName: "Pad Thai", cuisine: "Thai" },
            ],
            popularCuisines: [],
        });

        const recommendations = await getRecommendations("user-1");

        expect(recommendations).toHaveLength(3);
        expect(recommendations).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    reason: "You haven't tried this cuisine yet, give it a try!",
                }),
            ])
        );
    });

    it("serves cached recommendations without reloading the read model", async () => {
        getRecommendationReadModel.mockResolvedValue({
            recentMeals: [{ mealName: "Pizza", cuisine: "Italian" }],
            popularCuisines: ["Thai"],
        });

        const firstResponse = await getRecommendations("user-1");
        const secondResponse = await getRecommendations("user-1");

        expect(secondResponse).toEqual(firstResponse);
        expect(getRecommendationReadModel).toHaveBeenCalledTimes(1);
    });
});
