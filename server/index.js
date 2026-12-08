import app from "./app.js";
import pool from "./db.js";
import { createOutboxPoller } from "./shared/events/outbox-poller.js";

const PORT = process.env.PORT || 5000;
const outboxPoller = createOutboxPoller();
const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    outboxPoller.start();
});

async function shutdown(signal) {
    console.log(`Received ${signal}; shutting down.`);
    server.close(async error => {
        try {
            await outboxPoller.stop();
        } catch (pollerError) {
            console.error("Failed to stop the outbox poller cleanly.", pollerError);
            process.exitCode = 1;
        }
        try {
            await pool.end();
        } catch (poolError) {
            console.error("Failed to close the database pool cleanly.", poolError);
            process.exitCode = 1;
        }
        if (error) {
            console.error("Failed to close the HTTP server cleanly.", error);
            process.exitCode = 1;
        }
    });
}

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));