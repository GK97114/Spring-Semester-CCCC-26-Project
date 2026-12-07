import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_DIRECTORY = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../../.data/recommendation-snapshots"
);

/**
 * Create a JSON-file recommendation snapshot store.
 * @param {string} [directory] Directory for snapshots; defaults to server/.data or RECOMMENDATION_SNAPSHOT_DIR.
 * @returns {{get: (userId: string) => Promise<Object|null>, set: (userId: string, snapshot: Object) => Promise<void>}}
 */
export function createFileSnapshotStore(
    directory = process.env.RECOMMENDATION_SNAPSHOT_DIR || DEFAULT_DIRECTORY
) {
    const snapshotDirectory = resolve(directory);

    return {
        /**
         * Read a user's snapshot from disk.
         * @param {string} userId The ID of the user whose snapshot is requested.
         * @returns {Promise<Object|null>}
         */
        async get(userId) {
            try {
                const contents = await readFile(getSnapshotPath(snapshotDirectory, userId), "utf8");
                return JSON.parse(contents);
            } catch (error) {
                if (error.code === "ENOENT") {
                    return null;
                }

                throw error;
            }
        },

        /**
         * Atomically replace a user's snapshot on disk.
         * @param {string} userId The ID of the user whose snapshot is saved.
         * @param {Object} snapshot The recommendation snapshot.
         * @returns {Promise<void>}
         */
        async set(userId, snapshot) {
            await mkdir(snapshotDirectory, { recursive: true });

            const snapshotPath = getSnapshotPath(snapshotDirectory, userId);
            const temporaryPath = `${snapshotPath}.${randomUUID()}.tmp`;
            await writeFile(temporaryPath, JSON.stringify(snapshot), {
                encoding: "utf8",
                mode: 0o600,
            });
            await rename(temporaryPath, snapshotPath);
        },
    };
}

/**
 * Build a stable, filesystem-safe path without exposing the user ID in the filename.
 * @param {string} directory Directory holding snapshot files.
 * @param {string} userId The ID of the user whose path is generated.
 * @returns {string}
 */
function getSnapshotPath(directory, userId) {
    const fileKey = createHash("sha256").update(String(userId)).digest("hex");
    return join(directory, `${fileKey}.json`);
}
