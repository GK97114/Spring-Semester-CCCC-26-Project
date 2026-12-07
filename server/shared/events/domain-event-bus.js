import { EventEmitter } from "node:events";

export const DOMAIN_EVENTS = Object.freeze({
    MEAL_CREATED: "meal.created",
    MEAL_UPDATED: "meal.updated",
    MEAL_DELETED: "meal.deleted",
});

const mealMutationEvents = new Set(Object.values(DOMAIN_EVENTS));
const eventEmitter = new EventEmitter();

/**
 * @typedef {Object} MealMutationEvent
 * @property {string} userId The ID of the user who owns the meal.
 * @property {string} mealId The ID of the meal that changed.
 */

/**
 * Publish a meal mutation event after its database write succeeds.
 * @param {string} eventName A value from DOMAIN_EVENTS.
 * @param {MealMutationEvent} payload
 */
export function publishDomainEvent(eventName, payload) {
    if (!mealMutationEvents.has(eventName)) {
        throw new TypeError(`Unsupported domain event: ${eventName}`);
    }

    if (
        !payload ||
        typeof payload.userId !== "string" ||
        !payload.userId ||
        typeof payload.mealId !== "string" ||
        !payload.mealId
    ) {
        throw new TypeError(`Invalid payload for domain event: ${eventName}`);
    }

    eventEmitter.emit(eventName, payload);
}

/**
 * Subscribe to a meal mutation event.
 * @param {string} eventName A value from DOMAIN_EVENTS.
 * @param {(payload: MealMutationEvent) => void} listener
 * @returns {() => void} Unsubscribe function.
 */
export function subscribeToDomainEvent(eventName, listener) {
    if (!mealMutationEvents.has(eventName)) {
        throw new TypeError(`Unsupported domain event: ${eventName}`);
    }

    eventEmitter.on(eventName, listener);
    return () => eventEmitter.off(eventName, listener);
}
