import { EventEmitter } from "node:events";

export const DOMAIN_EVENTS = Object.freeze({
    MEAL_CREATED: "meal.created",
    MEAL_UPDATED: "meal.updated",
    MEAL_DELETED: "meal.deleted",
});

const mealMutationEvents = new Set(Object.values(DOMAIN_EVENTS));
const eventEmitter = new EventEmitter();
const namedConsumers = new Map(
    [...mealMutationEvents].map(eventName => [eventName, new Map()])
);

/**
 * @typedef {Object} MealMutationEvent
 * @property {string} userId The ID of the user who owns the meal.
 * @property {string} mealId The ID of the meal that changed.
 * @property {string} [eventId] The durable outbox event ID, when dispatched.
 */

export function assertValidDomainEvent(eventName, payload) {
    if (!mealMutationEvents.has(eventName)) {
        throw new TypeError(`Unsupported domain event: ${eventName}`);
    }

    if (
        !payload ||
        typeof payload.userId !== "string" ||
        !payload.userId ||
        typeof payload.mealId !== "string" ||
        !payload.mealId ||
        (
            payload.eventId !== undefined &&
            (typeof payload.eventId !== "string" || !payload.eventId)
        )
    ) {
        throw new TypeError(`Invalid payload for domain event: ${eventName}`);
    }
}

/**
 * Publish an in-process meal mutation event to all local listeners.
 * @param {string} eventName A value from DOMAIN_EVENTS.
 * @param {MealMutationEvent} payload
 */
export function publishDomainEvent(eventName, payload) {
    assertValidDomainEvent(eventName, payload);
    eventEmitter.emit(eventName, payload);
}

/**
 * Subscribe to a meal mutation event.
 * @param {string} eventName A value from DOMAIN_EVENTS.
 * @param {(payload: MealMutationEvent) => void} listener
 * @param {{consumerName?: string}} [options] Give durable outbox consumers a stable name.
 * @returns {() => void} Unsubscribe function.
 */
export function subscribeToDomainEvent(eventName, listener, { consumerName } = {}) {
    if (!mealMutationEvents.has(eventName)) {
        throw new TypeError(`Unsupported domain event: ${eventName}`);
    }
    if (typeof listener !== "function") {
        throw new TypeError("Domain event listener must be a function");
    }
    if (consumerName !== undefined) {
        if (typeof consumerName !== "string" || !consumerName.trim()) {
            throw new TypeError("consumerName must be a non-empty string");
        }
        if (namedConsumers.get(eventName).has(consumerName)) {
            throw new Error(
                `A consumer named "${consumerName}" is already registered for ${eventName}`
            );
        }
        namedConsumers.get(eventName).set(consumerName, listener);
    }

    eventEmitter.on(eventName, listener);
    return () => {
        eventEmitter.off(eventName, listener);
        if (consumerName !== undefined) {
            namedConsumers.get(eventName).delete(consumerName);
        }
    };
}

export function getDomainEventConsumers(eventName) {
    if (!mealMutationEvents.has(eventName)) {
        throw new TypeError(`Unsupported domain event: ${eventName}`);
    }
    return [...namedConsumers.get(eventName).keys()];
}

export async function dispatchDomainEventToConsumer(
    eventName,
    payload,
    consumerName,
    context = {}
) {
    assertValidDomainEvent(eventName, payload);
    const listener = namedConsumers.get(eventName)?.get(consumerName);
    if (!listener) {
        throw new Error(
            `No consumer named "${consumerName}" is registered for ${eventName}`
        );
    }
    await listener(payload, context);
}
