/**
 * Create a process-local recommendation snapshot store.
 * @returns {{get: (userId: string) => Promise<Object|null>, set: (userId: string, snapshot: Object) => Promise<void>}}
 */
export function createMemorySnapshotStore() {
    const snapshots = new Map();

    return {
        /**
         * Get a snapshot from this process's memory.
         * @param {string} userId The ID of the user whose snapshot is requested.
         * @returns {Promise<Object|null>}
         */
        async get(userId) {
            return snapshots.get(userId) ?? null;
        },

        /**
         * Save a snapshot in this process's memory.
         * @param {string} userId The ID of the user whose snapshot is saved.
         * @param {Object} snapshot The recommendation snapshot.
         * @returns {Promise<void>}
         */
        async set(userId, snapshot) {
            snapshots.set(userId, snapshot);
        },
    };
}
