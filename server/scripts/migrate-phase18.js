import { readFile } from "node:fs/promises";
import pool from "../db.js";

try {
    const migration = await readFile(
        new URL("../migrations/phase18-outbox.sql", import.meta.url),
        "utf8"
    );
    await pool.query(migration);
    console.log("Phase 18 outbox migration applied successfully.");
} catch (error) {
    console.error("Failed to apply the Phase 18 outbox migration.", error);
    process.exitCode = 1;
} finally {
    await pool.end();
}
