import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../db.js", () => ({
    default: {
        connect: vi.fn(),
        query: vi.fn(),
    },
}));

import {
    DOMAIN_EVENTS,
    subscribeToDomainEvent,
} from "../../shared/events/domain-event-bus.js";
import { createOutboxPoller } from "../../shared/events/outbox-poller.js";
import { replayOutboxEvent } from "../../shared/events/outbox-repository.js";

function createOutboxDatabase(events) {
    const processed = new Map();
    const completedEventIds = new Set();
    let transactionProcessed = null;
    let transactionCompleted = null;

    const client = {
        release: vi.fn(),
        query: vi.fn(async (query, parameters = []) => {
            if (query === "BEGIN") {
                transactionProcessed = new Map(
                    [...processed].map(([eventId, consumers]) => [
                        eventId,
                        new Set(consumers),
                    ])
                );
                transactionCompleted = new Set(completedEventIds);
                return { rows: [], rowCount: 0 };
            }
            if (query === "COMMIT") {
                processed.clear();
                for (const [eventId, consumers] of transactionProcessed) {
                    processed.set(eventId, consumers);
                }
                completedEventIds.clear();
                transactionCompleted.forEach(id => completedEventIds.add(id));
                transactionProcessed = null;
                transactionCompleted = null;
                return { rows: [], rowCount: 0 };
            }
            if (query === "ROLLBACK") {
                transactionProcessed = null;
                transactionCompleted = null;
                return { rows: [], rowCount: 0 };
            }
            if (query.includes("SELECT id, type, payload FROM outbox_events")) {
                const event = events.find(
                    candidate =>
                        candidate.id === parameters[0] &&
                        !transactionCompleted.has(candidate.id)
                );
                return { rows: event ? [event] : [], rowCount: event ? 1 : 0 };
            }
            if (query.includes("SELECT 1 FROM processed_events")) {
                const consumers = transactionProcessed.get(parameters[0]);
                const hasProcessed = consumers?.has(parameters[1]) || false;
                return {
                    rows: hasProcessed ? [{ "?column?": 1 }] : [],
                    rowCount: hasProcessed ? 1 : 0,
                };
            }
            if (query.includes("INSERT INTO processed_events")) {
                const [eventId, consumer] = parameters;
                if (!transactionProcessed.has(eventId)) {
                    transactionProcessed.set(eventId, new Set());
                }
                transactionProcessed.get(eventId).add(consumer);
                return { rows: [], rowCount: 1 };
            }
            if (query.includes("SET processed_at = NULL")) {
                const event = events.find(({ id }) => id === parameters[0]);
                if (event) {
                    transactionCompleted.delete(event.id);
                    return { rows: [], rowCount: 1 };
                }
                return { rows: [], rowCount: 0 };
            }
            if (query.includes("UPDATE outbox_events")) {
                transactionCompleted.add(parameters[0]);
                return { rows: [], rowCount: 1 };
            }
            if (query.includes("DELETE FROM processed_events")) {
                transactionProcessed.delete(parameters[0]);
                return { rows: [], rowCount: 1 };
            }
            throw new Error(`Unexpected SQL in outbox test: ${query}`);
        }),
    };

    const dbPool = {
        connect: vi.fn(async () => client),
        query: vi.fn(async (query, parameters) => {
            if (query.includes("SELECT id FROM outbox_events")) {
                const limit = parameters[0];
                return {
                    rows: events
                        .filter(({ id }) => !completedEventIds.has(id))
                        .slice(0, limit)
                        .map(({ id }) => ({ id })),
                };
            }
            throw new Error(`Unexpected pool SQL in outbox test: ${query}`);
        }),
    };

    return { dbPool, client, processed, completedEventIds };
}

const unsubscribers = [];

afterEach(() => {
    unsubscribers.splice(0).forEach(unsubscribe => unsubscribe());
});

describe("outbox poller", () => {
    it("dispatches each event to named consumers and records completion", async () => {
        const event = {
            id: "event-1",
            type: DOMAIN_EVENTS.MEAL_CREATED,
            payload: { userId: "user-1", mealId: "meal-1" },
        };
        const database = createOutboxDatabase([event]);
        const firstConsumer = vi.fn();
        const secondConsumer = vi.fn();
        unsubscribers.push(
            subscribeToDomainEvent(
                event.type,
                firstConsumer,
                { consumerName: "outbox-test-first" }
            ),
            subscribeToDomainEvent(
                event.type,
                secondConsumer,
                { consumerName: "outbox-test-second" }
            )
        );
        const poller = createOutboxPoller({
            dbPool: database.dbPool,
            logger: { error: vi.fn() },
        });

        await expect(poller.runOnce()).resolves.toEqual({ processed: 1, failed: 0 });
        await expect(poller.runOnce()).resolves.toEqual({ processed: 0, failed: 0 });

        expect(firstConsumer).toHaveBeenCalledWith({
            ...event.payload,
            eventId: event.id,
        }, { client: expect.any(Object) });
        expect(firstConsumer).toHaveBeenCalledOnce();
        expect(secondConsumer).toHaveBeenCalledOnce();
        expect(database.processed.get(event.id)).toEqual(
            new Set(["outbox-test-first", "outbox-test-second"])
        );
        expect(database.completedEventIds.has(event.id)).toBe(true);
        const claimQuery = database.client.query.mock.calls.find(
            ([query]) => query.includes("SELECT id, type, payload FROM outbox_events")
        );
        expect(claimQuery[0]).toMatch(/FOR UPDATE SKIP LOCKED/);
    });

    it("rolls back consumer markers after failure and retries the event", async () => {
        const event = {
            id: "event-2",
            type: DOMAIN_EVENTS.MEAL_UPDATED,
            payload: { userId: "user-1", mealId: "meal-2" },
        };
        const database = createOutboxDatabase([event]);
        const firstConsumer = vi.fn();
        const secondConsumer = vi.fn()
            .mockRejectedValueOnce(new Error("Temporary consumer failure"));
        unsubscribers.push(
            subscribeToDomainEvent(
                event.type,
                firstConsumer,
                { consumerName: "retry-test-first" }
            ),
            subscribeToDomainEvent(
                event.type,
                secondConsumer,
                { consumerName: "retry-test-second" }
            )
        );
        const logger = { error: vi.fn() };
        const poller = createOutboxPoller({
            dbPool: database.dbPool,
            logger,
        });

        await expect(poller.runOnce()).resolves.toEqual({ processed: 0, failed: 1 });
        expect(database.processed.has(event.id)).toBe(false);
        expect(database.completedEventIds.has(event.id)).toBe(false);

        await expect(poller.runOnce()).resolves.toEqual({ processed: 1, failed: 0 });
        expect(firstConsumer).toHaveBeenCalledTimes(2);
        expect(secondConsumer).toHaveBeenCalledTimes(2);
        expect(logger.error).toHaveBeenCalledOnce();
    });

    it("requeues a completed event and clears its per-consumer markers for replay", async () => {
        const event = {
            id: "event-3",
            type: DOMAIN_EVENTS.MEAL_DELETED,
            payload: { userId: "user-1", mealId: "meal-3" },
        };
        const database = createOutboxDatabase([event]);
        const consumer = vi.fn();
        unsubscribers.push(
            subscribeToDomainEvent(
                event.type,
                consumer,
                { consumerName: "replay-test-consumer" }
            )
        );
        const poller = createOutboxPoller({
            dbPool: database.dbPool,
            logger: { error: vi.fn() },
        });

        await poller.runOnce();
        await expect(replayOutboxEvent(event.id, database.dbPool)).resolves.toBe(true);
        await poller.runOnce();

        expect(consumer).toHaveBeenCalledTimes(2);
        expect(database.completedEventIds.has(event.id)).toBe(true);
    });
});
