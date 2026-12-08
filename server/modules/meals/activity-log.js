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
    const seenEventIds = new Set();
    const unsubscribeFunctions = mealMutationEvents.map(eventName =>
        subscribeToDomainEvent(eventName, ({ userId, mealId, eventId }) => {
            if (eventId && seenEventIds.has(eventId)) {
                return;
            }
            if (eventId) {
                seenEventIds.add(eventId);
            }
            entries.unshift({
                eventName,
                userId,
                mealId,
                eventId,
                occurredAt: new Date().toISOString(),
            });
            entries.length = Math.min(entries.length, MAX_ACTIVITY_ENTRIES);
            if (seenEventIds.size > MAX_ACTIVITY_ENTRIES * 10) {
                seenEventIds.delete(seenEventIds.values().next().value);
            }
        }, { consumerName: "meal-activity-log" })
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
