import { randomUUID } from "node:crypto";
import pool from "../../db.js";
import { withTransaction } from "../database/with-transaction.js";
import { assertValidDomainEvent } from "./domain-event-bus.js";

export async function appendOutboxEvent(client, eventName, payload) {
    assertValidDomainEvent(eventName, payload);
    const eventId = randomUUID();

    await client.query(
        `INSERT INTO outbox_events (id, type, payload)
        VALUES ($1, $2, $3::jsonb)`,
        [eventId, eventName, JSON.stringify(payload)]
    );

    return eventId;
}

export async function getPendingOutboxEventIds(dbPool = pool, limit = 25) {
    const result = await dbPool.query(
        `SELECT id FROM outbox_events
        WHERE processed_at IS NULL
        ORDER BY created_at ASC, id ASC
        LIMIT $1`,
        [limit]
    );

    return result.rows.map(({ id }) => id);
}

export async function lockPendingOutboxEvent(client, eventId) {
    const result = await client.query(
        `SELECT id, type, payload FROM outbox_events
        WHERE id = $1 AND processed_at IS NULL
        FOR UPDATE SKIP LOCKED`,
        [eventId]
    );

    return result.rows[0] || null;
}

export async function hasProcessedOutboxEventForConsumer(
    client,
    eventId,
    consumer
) {
    const result = await client.query(
        `SELECT 1 FROM processed_events
        WHERE event_id = $1 AND consumer = $2`,
        [eventId, consumer]
    );

    return result.rowCount > 0;
}

export async function markOutboxEventProcessedByConsumer(
    client,
    eventId,
    consumer
) {
    await client.query(
        `INSERT INTO processed_events (event_id, consumer)
        VALUES ($1, $2)
        ON CONFLICT (event_id, consumer) DO NOTHING`,
        [eventId, consumer]
    );
}

export async function markOutboxEventProcessed(client, eventId) {
    await client.query(
        `UPDATE outbox_events
        SET processed_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND processed_at IS NULL`,
        [eventId]
    );
}

export async function replayOutboxEvent(eventId, dbPool = pool) {
    return withTransaction(dbPool, async client => {
        const result = await client.query(
            `UPDATE outbox_events
            SET processed_at = NULL
            WHERE id = $1`,
            [eventId]
        );

        if (result.rowCount === 0) {
            return false;
        }

        await client.query(
            "DELETE FROM processed_events WHERE event_id = $1",
            [eventId]
        );
        return true;
    });
}
