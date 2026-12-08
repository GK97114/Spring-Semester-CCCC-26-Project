import pool from "../db.js";
import { readFile } from "node:fs/promises";

const schemaFiles = [
    new URL("../migrations/init.sql", import.meta.url),
    new URL("../migrations/phase18-outbox.sql", import.meta.url),
];

try {
    for (const schemaFile of schemaFiles) {
        await pool.query(await readFile(schemaFile, "utf8"));
    }
    console.log("Database initialized successfully.");
} catch (error) {
    console.error("Error initializing database.", error);
    process.exitCode = 1;
} finally {
    await pool.end();
}