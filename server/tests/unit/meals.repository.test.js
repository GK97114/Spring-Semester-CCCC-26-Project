import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../db.js", () => ({
    default: { query: vi.fn() },
}));

import pool from "../../db.js";
import {
    getMealHistoryForRecommendations,
    getPopularCuisinesOutsideUserCuisine,
    getRecentMealsForUser,
} from "../../modules/meals/repository.js";

beforeEach(() => {
    vi.clearAllMocks();
    pool.query.mockResolvedValue({ rows: [] });
});

describe("recent meal window", () => {
    it("uses the same exclusive 14-calendar-day cutoff for meals and recommendation history", async () => {
        await getRecentMealsForUser("user-1");
        await getMealHistoryForRecommendations("user-1");

        expect(pool.query).toHaveBeenCalledTimes(2);
        for (const [query] of pool.query.mock.calls) {
            expect(query).toMatch(
                /eaten_on\s*>\s*CURRENT_DATE\s*-\s*INTERVAL '14 days'/i
            );
            expect(query).not.toMatch(
                /eaten_on\s*>=\s*CURRENT_DATE\s*-\s*INTERVAL '14 days'/i
            );
        }
    });

    it("excludes the current user and cuisine from alternative-cuisine popularity", async () => {
        await getPopularCuisinesOutsideUserCuisine("user-1", "Italian");

        const [query, parameters] = pool.query.mock.calls[0];
        expect(query).toMatch(/WHERE user_id <> \$1/);
        expect(query).toMatch(
            /LOWER\(BTRIM\(cuisine\)\) <> LOWER\(BTRIM\(\$2::text\)\)/
        );
        expect(parameters).toEqual(["user-1", "Italian"]);
    });
});
