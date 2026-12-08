import { describe, expect, it } from "vitest";
import { createMealActivityLog } from "../../modules/meals/activity-log.js";
import {
    DOMAIN_EVENTS,
    publishDomainEvent,
} from "../../shared/events/domain-event-bus.js";

describe("meal activity log consumer", () => {
    it("records recent meal mutation events per user", () => {
        const activityLog = createMealActivityLog();
        try {
            publishDomainEvent(DOMAIN_EVENTS.MEAL_CREATED, {
                userId: "user-1",
                mealId: "meal-1",
            });
            publishDomainEvent(DOMAIN_EVENTS.MEAL_DELETED, {
                userId: "user-2",
                mealId: "meal-2",
            });

            expect(activityLog.getRecentActivity("user-1")).toEqual([
                expect.objectContaining({
                    eventName: DOMAIN_EVENTS.MEAL_CREATED,
                    userId: "user-1",
                    mealId: "meal-1",
                }),
            ]);
            expect(activityLog.getRecentActivity("user-2")).toEqual([
                expect.objectContaining({
                    eventName: DOMAIN_EVENTS.MEAL_DELETED,
                    userId: "user-2",
                    mealId: "meal-2",
                }),
            ]);
        } finally {
            activityLog.dispose();
        }
    });

    it("does not duplicate an outbox event that is replayed", () => {
        const activityLog = createMealActivityLog();
        const replayedEvent = {
            userId: "user-1",
            mealId: "meal-1",
            eventId: "event-1",
        };
        try {
            publishDomainEvent(DOMAIN_EVENTS.MEAL_CREATED, replayedEvent);
            publishDomainEvent(DOMAIN_EVENTS.MEAL_CREATED, replayedEvent);

            expect(activityLog.getRecentActivity("user-1")).toHaveLength(1);
        } finally {
            activityLog.dispose();
        }
    });
});
