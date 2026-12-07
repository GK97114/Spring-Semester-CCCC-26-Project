import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    getMealHistoryForRecommendations,
    getPopularCuisinesExcludingUser,
    getPopularMealNamesOutsideCuisine,
} from "../modules/meals/index.js";
import { getRecommendationReadModel } from "../modules/recommendations/read-model.js";

vi.mock("../modules/meals/index.js", () => ({
    getMealHistoryForRecommendations: vi.fn(),
    getPopularCuisinesExcludingUser: vi.fn(),
    getPopularMealNamesOutsideCuisine: vi.fn(),
}));

beforeEach(() => {
    vi.clearAllMocks();
});

describe("recommendation read model", () => {
    it("loads only history and popular cuisines for users with fewer than five meals", async () => {
        getMealHistoryForRecommendations.mockResolvedValue([
            { meal_name: "Pizza", cuisine: "Italian" },
            { meal_name: "Tacos", cuisine: "Mexican" },
        ]);
        getPopularCuisinesExcludingUser.mockResolvedValue([
            { cuisine: "Thai" },
            { cuisine: "Indian" },
        ]);

        const readModel = await getRecommendationReadModel("user-1");

        expect(readModel).toEqual({
            recentMeals: [
                { mealName: "Pizza", cuisine: "Italian" },
                { mealName: "Tacos", cuisine: "Mexican" },
            ],
            popularCuisines: ["Thai", "Indian"],
            popularMealNames: [],
        });
        expect(getPopularCuisinesExcludingUser).toHaveBeenCalledWith("user-1");
        expect(getPopularMealNamesOutsideCuisine).not.toHaveBeenCalled();
    });

    it("loads popular meal names when all five or more recent meals share a cuisine", async () => {
        getMealHistoryForRecommendations.mockResolvedValue(
            Array.from({ length: 5 }, (_, index) => ({
                meal_name: `Meal ${index + 1}`,
                cuisine: "Italian",
            }))
        );
        getPopularMealNamesOutsideCuisine.mockResolvedValue([
            { meal_name: "Tacos" },
            { meal_name: "Sushi" },
        ]);

        const readModel = await getRecommendationReadModel("user-1");

        expect(readModel.popularMealNames).toEqual(["Tacos", "Sushi"]);
        expect(readModel.popularCuisines).toEqual([]);
        expect(getPopularMealNamesOutsideCuisine).toHaveBeenCalledWith("Italian");
        expect(getPopularCuisinesExcludingUser).not.toHaveBeenCalled();
    });

    it("loads no popularity data for varied history", async () => {
        getMealHistoryForRecommendations.mockResolvedValue([
            { meal_name: "Pizza", cuisine: "Italian" },
            { meal_name: "Tacos", cuisine: "Mexican" },
            { meal_name: "Sushi", cuisine: "Japanese" },
            { meal_name: "Curry", cuisine: "Indian" },
            { meal_name: "Pad Thai", cuisine: "Thai" },
        ]);

        const readModel = await getRecommendationReadModel("user-1");

        expect(readModel.popularCuisines).toEqual([]);
        expect(readModel.popularMealNames).toEqual([]);
        expect(getPopularCuisinesExcludingUser).not.toHaveBeenCalled();
        expect(getPopularMealNamesOutsideCuisine).not.toHaveBeenCalled();
    });
});
