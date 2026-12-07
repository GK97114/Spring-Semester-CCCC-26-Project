import { describe, expect, it, vi } from "vitest";
import {
    DOMAIN_EVENTS,
    publishDomainEvent,
    subscribeToDomainEvent,
} from "../../shared/events/domain-event-bus.js";

describe("domain event bus", () => {
    it("publishes a meal event to subscribers and supports unsubscribing", () => {
        const listener = vi.fn();
        const unsubscribe = subscribeToDomainEvent(
            DOMAIN_EVENTS.MEAL_CREATED,
            listener
        );
        const payload = { userId: "user-1", mealId: "meal-1" };

        publishDomainEvent(DOMAIN_EVENTS.MEAL_CREATED, payload);
        unsubscribe();
        publishDomainEvent(DOMAIN_EVENTS.MEAL_CREATED, payload);

        expect(listener).toHaveBeenCalledTimes(1);
        expect(listener).toHaveBeenCalledWith(payload);
    });

    it("rejects unsupported event names and malformed payloads", () => {
        expect(() => publishDomainEvent("meal.archived", {}))
            .toThrow("Unsupported domain event: meal.archived");
        expect(() => publishDomainEvent(DOMAIN_EVENTS.MEAL_CREATED, { userId: "user-1" }))
            .toThrow("Invalid payload for domain event: meal.created");
        expect(() => subscribeToDomainEvent("meal.archived", vi.fn()))
            .toThrow("Unsupported domain event: meal.archived");
    });
});
