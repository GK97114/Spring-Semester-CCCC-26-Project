import { createFileSnapshotStore } from "./stores/file-store.js";
import { createMemorySnapshotStore } from "./stores/memory-store.js";

/**
 * Create a store that checks process memory before disk and writes snapshots to both.
 * @param {{memoryStore?: Object, fileStore?: Object}} [stores] Optional stores for configuration and tests.
 * @returns {{get: (userId: string) => Promise<Object|null>, set: (userId: string, snapshot: Object) => Promise<void>}}
 */
export function createRecommendationSnapshotStore({
    memoryStore = createMemorySnapshotStore(),
    fileStore = createFileSnapshotStore(),
} = {}) {
    return {
        /**
         * Get a snapshot from memory, loading it from disk when needed.
         * @param {string} userId The ID of the user whose snapshot is requested.
         * @returns {Promise<Object|null>}
         */
        async get(userId) {
            const memorySnapshot = await memoryStore.get(userId);
            if (memorySnapshot !== null) {
                return memorySnapshot;
            }

            const fileSnapshot = await fileStore.get(userId);
            if (fileSnapshot !== null) {
                await memoryStore.set(userId, fileSnapshot);
            }

            return fileSnapshot;
        },

        /**
         * Save a snapshot to memory and disk.
         * @param {string} userId The ID of the user whose snapshot is saved.
         * @param {Object} snapshot The recommendation snapshot.
         * @returns {Promise<void>}
         */
        async set(userId, snapshot) {
            await memoryStore.set(userId, snapshot);
            await fileStore.set(userId, snapshot);
        },
    };
}

const recommendationSnapshotStore = createRecommendationSnapshotStore();

export default recommendationSnapshotStore;
