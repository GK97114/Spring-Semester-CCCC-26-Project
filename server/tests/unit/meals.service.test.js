import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../modules/meals/repository.js", () => ({
    deleteMealForUser: vi.fn(),
    getMealHistoryForRecommendations: vi.fn(),
    getPopularCuisinesExcludingUser: vi.fn(),
    getPopularCuisinesOutsideUserCuisine: vi.fn(),
    getRecentMealsForUser: vi.fn(),
    insertMeal: vi.fn(),
    updateMealForUser: vi.fn(),
}));

import {
    deleteMealForUser,
    insertMeal,
    updateMealForUser,
} from "../../modules/meals/repository.js";
import {
    createMeal,
    deleteMeal,
    updateMeal,
} from "../../modules/meals/service.js";
import {
    DOMAIN_EVENTS,
    subscribeToDomainEvent,
} from "../../shared/events/domain-event-bus.js";

const eventUnsubscribers = [];

beforeEach(() => {
    vi.clearAllMocks();
});

afterEach(() => {
    vi.useRealTimers();
    eventUnsubscribers.splice(0).forEach(unsubscribe => unsubscribe());
});

function listenFor(eventName) {
    const listener = vi.fn();
    eventUnsubscribers.push(subscribeToDomainEvent(eventName, listener));
    return listener;
}

describe("meal date defaults", () => {
    it("uses the current date in the supplied client time zone", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-04-01T01:00:00.000Z"));

        await createMeal("user-1", {
            mealName: "Tacos",
            cuisine: "Mexican",
            timeZone: "America/Los_Angeles",
        });

        expect(insertMeal).toHaveBeenCalledWith(
            expect.objectContaining({ eatenOn: "2026-03-31" })
        );
    });

    it("uses UTC when no client time zone is supplied", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-04-01T01:00:00.000Z"));

        await createMeal("user-1", {
            mealName: "Tacos",
            cuisine: "Mexican",
        });

        expect(insertMeal).toHaveBeenCalledWith(
            expect.objectContaining({ eatenOn: "2026-04-01" })
        );
    });

    it("rejects an invalid time zone instead of silently choosing a date", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-04-01T01:00:00.000Z"));

        await expect(
            createMeal("user-1", {
                mealName: "Tacos",
                cuisine: "Mexican",
                timeZone: "Not/A_Time_Zone",
            })
        ).resolves.toEqual({ validationError: "Invalid client time zone" });
        expect(insertMeal).not.toHaveBeenCalled();
    });

    it("publishes a meal-created event after the database write succeeds", async () => {
        const listener = listenFor(DOMAIN_EVENTS.MEAL_CREATED);

        await createMeal("user-1", {
            mealName: "Tacos",
            cuisine: "Mexican",
        });

        expect(listener).toHaveBeenCalledWith({
            userId: "user-1",
            mealId: insertMeal.mock.calls[0][0].id,
        });
    });

    it("does not publish a meal-created event when the database write fails", async () => {
        const listener = listenFor(DOMAIN_EVENTS.MEAL_CREATED);
        const databaseError = new Error("Insert failed");
        insertMeal.mockRejectedValue(databaseError);

        await expect(
            createMeal("user-1", {
                mealName: "Tacos",
                cuisine: "Mexican",
            })
        ).rejects.toBe(databaseError);

        expect(listener).not.toHaveBeenCalled();
    });

    it("publishes update and delete events only when a meal was changed", async () => {
        const updateListener = listenFor(DOMAIN_EVENTS.MEAL_UPDATED);
        const deleteListener = listenFor(DOMAIN_EVENTS.MEAL_DELETED);
        updateMealForUser.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
        deleteMealForUser.mockResolvedValueOnce(1).mockResolvedValueOnce(0);

        await expect(
            updateMeal("user-1", "meal-1", {
                mealName: "Tacos",
                cuisine: "Mexican",
            })
        ).resolves.toEqual({ updated: true });
        await expect(
            updateMeal("user-1", "missing-meal", {
                mealName: "Tacos",
                cuisine: "Mexican",
            })
        ).resolves.toEqual({ updated: false });
        await expect(deleteMeal("user-1", "meal-2")).resolves.toBe(true);
        await expect(deleteMeal("user-1", "missing-meal")).resolves.toBe(false);

        expect(updateListener).toHaveBeenCalledTimes(1);
        expect(updateListener).toHaveBeenCalledWith({
            userId: "user-1",
            mealId: "meal-1",
        });
        expect(deleteListener).toHaveBeenCalledTimes(1);
        expect(deleteListener).toHaveBeenCalledWith({
            userId: "user-1",
            mealId: "meal-2",
        });
    });
});
