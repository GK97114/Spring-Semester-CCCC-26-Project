import {
    DOMAIN_EVENTS,
    subscribeToDomainEvent,
} from "../../shared/events/domain-event-bus.js";

const MAX_ACTIVITY_ENTRIES = 100;
const mealMutationEvents = [
    DOMAIN_EVENTS.MEAL_CREATED,
    DOMAIN_EVENTS.MEAL_UPDATED,
    DOMAIN_EVENTS.MEAL_DELETED,
];

export function createMealActivityLog() {
    const entries = [];
    const unsubscribeFunctions = mealMutationEvents.map(eventName =>
        subscribeToDomainEvent(eventName, ({ userId, mealId }) => {
            entries.unshift({
                eventName,
                userId,
                mealId,
                occurredAt: new Date().toISOString(),
            });
            entries.length = Math.min(entries.length, MAX_ACTIVITY_ENTRIES);
        })
    );

    return {
        getRecentActivity(userId, limit = 10) {
            return entries
                .filter(entry => entry.userId === userId)
                .slice(0, limit)
                .map(entry => ({ ...entry }));
        },
        dispose() {
            unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
        },
    };
}
