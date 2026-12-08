import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../db.js", () => ({
    default: {
        query: vi.fn(),
        connect: vi.fn(),
    },
}));

import pool from "../../db.js";
import {
    getMealHistoryForRecommendations,
    getPopularCuisinesOutsideUserCuisine,
    getRecentMealsForUser,
    insertMeal,
    updateMealForUser,
    deleteMealForUser,
} from "../../modules/meals/repository.js";

const transactionClient = {
    query: vi.fn(),
    release: vi.fn(),
};

beforeEach(() => {
    vi.clearAllMocks();
    pool.query.mockResolvedValue({ rows: [] });
    pool.connect.mockResolvedValue(transactionClient);
    transactionClient.query.mockResolvedValue({ rows: [], rowCount: 1 });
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

describe("transactional meal mutation outbox writes", () => {
    const meal = {
        id: "meal-1",
        userId: "user-1",
        mealName: "Tacos",
        cuisine: "Mexican",
        eatenOn: "2026-05-10",
    };

    it("commits meal creation and its outbox event in one transaction", async () => {
        await insertMeal(meal);

        const statements = transactionClient.query.mock.calls.map(([query]) => query);
        expect(statements[0]).toBe("BEGIN");
        expect(statements[1]).toMatch(/INSERT INTO meals/);
        expect(statements[2]).toMatch(/INSERT INTO outbox_events/);
        expect(transactionClient.query.mock.calls[2][1][1]).toBe("meal.created");
        expect(JSON.parse(transactionClient.query.mock.calls[2][1][2])).toEqual({
            userId: "user-1",
            mealId: "meal-1",
        });
        expect(statements[3]).toBe("COMMIT");
        expect(transactionClient.release).toHaveBeenCalledOnce();
    });

    it("rolls back the meal write when inserting its outbox event fails", async () => {
        const outboxError = new Error("Outbox insert failed");
        transactionClient.query.mockImplementation(async query => {
            if (query.includes("INSERT INTO outbox_events")) {
                throw outboxError;
            }
            return { rows: [], rowCount: 1 };
        });

        await expect(insertMeal(meal)).rejects.toBe(outboxError);

        const statements = transactionClient.query.mock.calls.map(([query]) => query);
        expect(statements).toEqual([
            "BEGIN",
            expect.stringMatching(/INSERT INTO meals/),
            expect.stringMatching(/INSERT INTO outbox_events/),
            "ROLLBACK",
        ]);
        expect(statements).not.toContain("COMMIT");
    });

    it("writes update and delete events only when a meal row changed", async () => {
        transactionClient.query.mockImplementation(async query => ({
            rows: [],
            rowCount: (
                query.includes("UPDATE meals") ||
                query.includes("DELETE FROM meals")
            ) ? 1 : 0,
        }));
        await updateMealForUser({
            id: "meal-1",
            userId: "user-1",
            mealName: "Tacos",
            cuisine: "Mexican",
            location: null,
            rating: null,
            eatenOn: null,
        });

        const updateOutboxCall = transactionClient.query.mock.calls.find(
            ([query]) => query.includes("INSERT INTO outbox_events")
        );
        expect(updateOutboxCall[1][1]).toBe("meal.updated");

        transactionClient.query.mockClear();
        await deleteMealForUser({ id: "meal-1", userId: "user-1" });
        const deleteOutboxCall = transactionClient.query.mock.calls.find(
            ([query]) => query.includes("INSERT INTO outbox_events")
        );
        expect(deleteOutboxCall[1][1]).toBe("meal.deleted");

        transactionClient.query.mockImplementation(async () => ({
            rows: [],
            rowCount: 0,
        }));
        transactionClient.query.mockClear();
        await deleteMealForUser({ id: "missing", userId: "user-1" });
        expect(transactionClient.query.mock.calls.some(
            ([query]) => query.includes("INSERT INTO outbox_events")
        )).toBe(false);
    });
});
