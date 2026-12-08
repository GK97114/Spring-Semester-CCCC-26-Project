export const CIRCUIT_BREAKER_STATES = Object.freeze({
    CLOSED: "closed",
    OPEN: "open",
    HALF_OPEN: "half-open",
});

export class CircuitBreakerOpenError extends Error {
    constructor(retryAfterMs) {
        super("Circuit breaker is open");
        this.name = "CircuitBreakerOpenError";
        this.retryAfterMs = retryAfterMs;
    }
}

/**
 * Create a breaker that opens after consecutive operation failures.
 * @param {Object} [options]
 * @param {number} [options.failureThreshold]
 * @param {number} [options.resetTimeoutMs]
 * @param {() => number} [options.now]
 */
export function createCircuitBreaker({
    failureThreshold = 3,
    resetTimeoutMs = 30_000,
    now = Date.now,
} = {}) {
    if (!Number.isInteger(failureThreshold) || failureThreshold < 1) {
        throw new RangeError("failureThreshold must be a positive integer");
    }
    if (!Number.isFinite(resetTimeoutMs) || resetTimeoutMs < 1) {
        throw new RangeError("resetTimeoutMs must be a positive number");
    }
    if (typeof now !== "function") {
        throw new TypeError("now must be a function");
    }

    let state = CIRCUIT_BREAKER_STATES.CLOSED;
    let consecutiveFailures = 0;
    let openedAt = null;
    let halfOpenProbeInFlight = false;
    let generation = 0;

    function open() {
        state = CIRCUIT_BREAKER_STATES.OPEN;
        consecutiveFailures = 0;
        openedAt = now();
        generation += 1;
    }

    return {
        async execute(operation) {
            if (typeof operation !== "function") {
                throw new TypeError("Circuit breaker operation must be a function");
            }

            if (state === CIRCUIT_BREAKER_STATES.OPEN) {
                const retryAfterMs = resetTimeoutMs - (now() - openedAt);
                if (retryAfterMs > 0) {
                    throw new CircuitBreakerOpenError(retryAfterMs);
                }
                state = CIRCUIT_BREAKER_STATES.HALF_OPEN;
            }

            const isProbe = state === CIRCUIT_BREAKER_STATES.HALF_OPEN;
            if (isProbe && halfOpenProbeInFlight) {
                throw new CircuitBreakerOpenError(0);
            }
            if (isProbe) {
                halfOpenProbeInFlight = true;
            }

            const operationGeneration = generation;
            try {
                const result = await operation();
                if (operationGeneration === generation) {
                    consecutiveFailures = 0;
                    if (state === CIRCUIT_BREAKER_STATES.HALF_OPEN) {
                        state = CIRCUIT_BREAKER_STATES.CLOSED;
                        openedAt = null;
                        generation += 1;
                    }
                }
                return result;
            } catch (error) {
                if (operationGeneration === generation) {
                    if (state === CIRCUIT_BREAKER_STATES.HALF_OPEN) {
                        open();
                    } else if (state === CIRCUIT_BREAKER_STATES.CLOSED) {
                        consecutiveFailures += 1;
                        if (consecutiveFailures >= failureThreshold) {
                            open();
                        }
                    }
                }
                throw error;
            } finally {
                if (isProbe) {
                    halfOpenProbeInFlight = false;
                }
            }
        },

        getState() {
            return state;
        },

        reset() {
            state = CIRCUIT_BREAKER_STATES.CLOSED;
            consecutiveFailures = 0;
            openedAt = null;
            halfOpenProbeInFlight = false;
            generation += 1;
        },
    };
}
