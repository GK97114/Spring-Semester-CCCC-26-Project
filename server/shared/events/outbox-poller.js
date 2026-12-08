import pool from "../../db.js";
import { withTransaction } from "../database/with-transaction.js";
import {
    dispatchDomainEventToConsumer,
    getDomainEventConsumers,
} from "./domain-event-bus.js";
import {
    getPendingOutboxEventIds,
    hasProcessedOutboxEventForConsumer,
    lockPendingOutboxEvent,
    markOutboxEventProcessed,
    markOutboxEventProcessedByConsumer,
} from "./outbox-repository.js";

export function createOutboxPoller({
    dbPool = pool,
    intervalMs = 1_000,
    batchSize = 25,
    logger = console,
} = {}) {
    if (!Number.isFinite(intervalMs) || intervalMs < 1) {
        throw new RangeError("intervalMs must be a positive number");
    }
    if (!Number.isInteger(batchSize) || batchSize < 1) {
        throw new RangeError("batchSize must be a positive integer");
    }
    if (!logger || typeof logger.error !== "function") {
        throw new TypeError("logger.error must be a function");
    }

    let timer = null;
    let inFlightRun = null;

    async function processEvent(eventId) {
        return withTransaction(dbPool, async client => {
            const event = await lockPendingOutboxEvent(client, eventId);
            if (!event) {
                return false;
            }

            const consumers = getDomainEventConsumers(event.type);
            if (consumers.length === 0) {
                throw new Error(
                    `No registered consumers for outbox event type: ${event.type}`
                );
            }

            const payload = {
                ...event.payload,
                eventId: event.id,
            };

            for (const consumer of consumers) {
                const alreadyProcessed =
                    await hasProcessedOutboxEventForConsumer(
                        client,
                        event.id,
                        consumer
                    );
                if (alreadyProcessed) {
                    continue;
                }

                await dispatchDomainEventToConsumer(
                    event.type,
                    payload,
                    consumer,
                    { client }
                );
                await markOutboxEventProcessedByConsumer(
                    client,
                    event.id,
                    consumer
                );
            }

            await markOutboxEventProcessed(client, event.id);
            return true;
        });
    }

    async function processBatch() {
        const eventIds = await getPendingOutboxEventIds(dbPool, batchSize);
        let processed = 0;
        let failed = 0;

        for (const eventId of eventIds) {
            try {
                if (await processEvent(eventId)) {
                    processed += 1;
                }
            } catch (error) {
                failed += 1;
                logger.error(`Failed to process outbox event ${eventId}.`, error);
            }
        }

        return { processed, failed };
    }

    function runOnce() {
        if (!inFlightRun) {
            inFlightRun = processBatch().finally(() => {
                inFlightRun = null;
            });
        }
        return inFlightRun;
    }

    function start() {
        if (timer) {
            return;
        }

        const run = () => {
            runOnce().catch(error => {
                logger.error("Outbox polling failed.", error);
            });
        };

        run();
        timer = setInterval(run, intervalMs);
        timer.unref?.();
    }

    async function stop() {
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
        if (inFlightRun) {
            await inFlightRun;
        }
    }

    return { runOnce, start, stop };
}
