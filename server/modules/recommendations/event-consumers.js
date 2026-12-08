import {
    DOMAIN_EVENTS,
    subscribeToDomainEvent,
} from "../../shared/events/domain-event-bus.js";
import { recommendationCache } from "./cache.js";

const mealMutationEvents = [
    DOMAIN_EVENTS.MEAL_CREATED,
    DOMAIN_EVENTS.MEAL_UPDATED,
    DOMAIN_EVENTS.MEAL_DELETED,
];

export function registerRecommendationCacheInvalidation() {
    const unsubscribeFunctions = mealMutationEvents.map(eventName =>
        subscribeToDomainEvent(eventName, ({ userId }) => {
            recommendationCache.invalidate(userId);
        }, { consumerName: "recommendation-cache-invalidator" })
    );

    return () => unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
}
