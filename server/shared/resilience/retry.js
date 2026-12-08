const sleep = delayMs =>
    new Promise(resolve => setTimeout(resolve, delayMs));

/**
 * Retry an operation a bounded number of times with capped exponential backoff.
 * @param {() => Promise<*>} operation
 * @param {Object} [options]
 * @param {number} [options.maxAttempts]
 * @param {number} [options.baseDelayMs]
 * @param {number} [options.maxDelayMs]
 * @param {(error: Error) => boolean} [options.shouldRetry]
 * @param {(delayMs: number) => Promise<void>} [options.wait]
 * @returns {Promise<*>}
 */
export async function retryWithBackoff(
    operation,
    {
        maxAttempts = 2,
        baseDelayMs = 100,
        maxDelayMs = 250,
        shouldRetry = () => true,
        wait = sleep,
    } = {}
) {
    if (typeof operation !== "function") {
        throw new TypeError("Retry operation must be a function");
    }
    if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
        throw new RangeError("maxAttempts must be a positive integer");
    }
    if (
        !Number.isFinite(baseDelayMs) ||
        baseDelayMs < 0 ||
        !Number.isFinite(maxDelayMs) ||
        maxDelayMs < 0
    ) {
        throw new RangeError("Retry delays must be non-negative numbers");
    }
    if (typeof shouldRetry !== "function" || typeof wait !== "function") {
        throw new TypeError("Retry predicate and wait must be functions");
    }

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
            return await operation(attempt);
        } catch (error) {
            if (attempt === maxAttempts || !shouldRetry(error)) {
                throw error;
            }

            const delayMs = Math.min(
                baseDelayMs * (2 ** (attempt - 1)),
                maxDelayMs
            );
            await wait(delayMs);
        }
    }
}
