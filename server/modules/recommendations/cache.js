export const RECOMMENDATION_CACHE_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 500;

/**
 * Create a bounded, per-user recommendation cache.
 * @param {Object} [options]
 * @param {number} [options.ttlMs]
 * @param {number} [options.maxEntries]
 * @param {() => number} [options.now]
 */
export function createRecommendationCache({
    ttlMs = RECOMMENDATION_CACHE_TTL_MS,
    maxEntries = MAX_CACHE_ENTRIES,
    now = Date.now,
} = {}) {
    const entries = new Map();

    return {
        get(userId) {
            const entry = entries.get(userId);
            if (!entry) {
                return undefined;
            }

            if (entry.expiresAt <= now()) {
                entries.delete(userId);
                return undefined;
            }

            return entry.recommendations;
        },

        set(userId, recommendations) {
            const currentTime = now();
            for (const [cachedUserId, entry] of entries) {
                if (entry.expiresAt <= currentTime) {
                    entries.delete(cachedUserId);
                }
            }

            if (!entries.has(userId) && entries.size >= maxEntries) {
                const oldestUserId = entries.keys().next().value;
                entries.delete(oldestUserId);
            }

            entries.set(userId, {
                recommendations,
                expiresAt: currentTime + ttlMs,
            });
        },

        invalidate(userId) {
            entries.delete(userId);
        },

        clear() {
            entries.clear();
        },
    };
}

export const recommendationCache = createRecommendationCache();
