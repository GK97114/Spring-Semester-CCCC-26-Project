import pool from "../db.js";
import { replayOutboxEvent } from "../shared/events/outbox-repository.js";

const eventId = process.argv[2];

try {
    if (!eventId) {
        throw new Error(
            "Usage: npm run replay:outbox -- <outbox-event-uuid>"
        );
    }

    const replayed = await replayOutboxEvent(eventId);
    if (!replayed) {
        throw new Error(`Outbox event not found: ${eventId}`);
    }

    console.log(`Outbox event ${eventId} queued for replay.`);
} catch (error) {
    console.error("Failed to replay outbox event.", error);
    process.exitCode = 1;
} finally {
    await pool.end();
}
