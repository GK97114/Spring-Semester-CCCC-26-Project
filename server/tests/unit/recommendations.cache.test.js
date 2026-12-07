import { afterEach, describe, expect, it } from "vitest";
import {
    createRecommendationCache,
    recommendationCache,
} from "../../modules/recommendations/cache.js";
import { registerRecommendationCacheInvalidation } from "../../modules/recommendations/event-consumers.js";
import {
    DOMAIN_EVENTS,
    publishDomainEvent,
} from "../../shared/events/domain-event-bus.js";

const eventConsumerUnsubscribers = [];

describe("recommendation cache", () => {
    afterEach(() => {
        recommendationCache.clear();
        eventConsumerUnsubscribers.splice(0).forEach(unsubscribe => unsubscribe());
    });

    it("returns a miss before a value is cached and a hit after it is cached", () => {
        const cache = createRecommendationCache();
        const recommendations = [{ cuisine: "Thai", reason: "Try something new." }];

        expect(cache.get("user-1")).toBeUndefined();
        cache.set("user-1", recommendations);
        expect(cache.get("user-1")).toBe(recommendations);
    });

    it("expires entries after their TTL", () => {
        let currentTime = 100;
        const cache = createRecommendationCache({
            ttlMs: 50,
            now: () => currentTime,
        });
        cache.set("user-1", []);

        currentTime = 149;
        expect(cache.get("user-1")).toEqual([]);
        currentTime = 150;
        expect(cache.get("user-1")).toBeUndefined();
    });

    it("bounds its size and evicts the oldest entry when full", () => {
        const cache = createRecommendationCache({ maxEntries: 2 });
        cache.set("user-1", []);
        cache.set("user-2", []);
        cache.set("user-3", []);

        expect(cache.get("user-1")).toBeUndefined();
        expect(cache.get("user-2")).toEqual([]);
        expect(cache.get("user-3")).toEqual([]);
    });

    it.each(Object.values(DOMAIN_EVENTS))(
        "invalidates only the affected user's cache on %s",
        eventName => {
            eventConsumerUnsubscribers.push(registerRecommendationCacheInvalidation());
            recommendationCache.set("user-1", [{ cuisine: "Thai" }]);
            recommendationCache.set("user-2", [{ cuisine: "Italian" }]);

            publishDomainEvent(eventName, { userId: "user-1", mealId: "meal-1" });

            expect(recommendationCache.get("user-1")).toBeUndefined();
            expect(recommendationCache.get("user-2")).toEqual([
                { cuisine: "Italian" },
            ]);
        }
    );
});
