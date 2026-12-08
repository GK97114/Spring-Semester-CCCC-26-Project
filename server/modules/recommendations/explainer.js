import {
    CircuitBreakerOpenError,
    createCircuitBreaker,
} from "../../shared/resilience/circuit-breaker.js";
import { retryWithBackoff } from "../../shared/resilience/retry.js";

const REQUEST_TIMEOUT_MS = 2_000;
const MAX_EXPLANATION_LENGTH = 240;

class ExplainerConfigurationError extends Error {}

class ExplainerProviderError extends Error {
    constructor(message, { retryable = false, cause } = {}) {
        super(message, { cause });
        this.name = "ExplainerProviderError";
        this.retryable = retryable;
    }
}

function readProviderConfig() {
    const endpoint = process.env.RECOMMENDATION_EXPLAINER_URL?.trim();
    const apiKey = process.env.RECOMMENDATION_EXPLAINER_API_KEY?.trim();

    if (!endpoint && !apiKey) {
        return null;
    }
    if (!endpoint || !apiKey) {
        throw new ExplainerConfigurationError(
            "RECOMMENDATION_EXPLAINER_URL and RECOMMENDATION_EXPLAINER_API_KEY must both be configured"
        );
    }

    let url;
    try {
        url = new URL(endpoint);
    } catch (cause) {
        throw new ExplainerConfigurationError("RECOMMENDATION_EXPLAINER_URL must be an absolute URL", {
            cause,
        });
    }

    const usesLocalHttp =
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !usesLocalHttp) {
        throw new ExplainerConfigurationError(
            "RECOMMENDATION_EXPLAINER_URL must use HTTPS (HTTP is allowed only for localhost)"
        );
    }
    if (url.username || url.password) {
        throw new ExplainerConfigurationError(
            "RECOMMENDATION_EXPLAINER_URL must not contain credentials"
        );
    }

    return { url: url.toString(), apiKey };
}

function validateProviderResponse(payload, recommendations) {
    if (
        !payload ||
        !Array.isArray(payload.explanations) ||
        payload.explanations.length !== recommendations.length
    ) {
        throw new ExplainerProviderError("Provider returned an invalid response");
    }

    return recommendations.map((recommendation, index) => {
        const explanation = payload.explanations[index];
        if (
            !explanation ||
            explanation.cuisine !== recommendation.cuisine ||
            typeof explanation.reason !== "string" ||
            !explanation.reason.trim() ||
            explanation.reason.trim().length > MAX_EXPLANATION_LENGTH
        ) {
            throw new ExplainerProviderError("Provider returned an invalid explanation");
        }

        return {
            cuisine: recommendation.cuisine,
            reason: explanation.reason.trim(),
        };
    });
}

async function requestProviderExplanations({
    config,
    recommendations,
    fetchImpl,
    timeoutMs,
}) {
    const controller = new AbortController();
    let timeoutId;
    const request = (async () => {
        let response;
        try {
            response = await fetchImpl(config.url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${config.apiKey}`,
                },
                body: JSON.stringify({
                    cuisines: recommendations.map(({ cuisine }) => cuisine),
                }),
                signal: controller.signal,
            });
        } catch (cause) {
            throw new ExplainerProviderError("Provider request failed", {
                retryable: true,
                cause,
            });
        }

        if (!response || typeof response.ok !== "boolean") {
            throw new ExplainerProviderError("Provider returned an invalid HTTP response");
        }
        if (!response.ok) {
            const retryable = response.status === 429 || response.status >= 500;
            throw new ExplainerProviderError(
                `Provider returned HTTP ${response.status}`,
                { retryable }
            );
        }

        let payload;
        try {
            payload = await response.json();
        } catch (cause) {
            throw new ExplainerProviderError("Provider returned invalid JSON", {
                cause,
            });
        }

        return validateProviderResponse(payload, recommendations);
    })();

    const timeout = new Promise((resolve, reject) => {
        timeoutId = setTimeout(() => {
            controller.abort();
            reject(new ExplainerProviderError("Provider request timed out", {
                retryable: true,
            }));
        }, timeoutMs);
    });

    try {
        return await Promise.race([request, timeout]);
    } finally {
        clearTimeout(timeoutId);
    }
}

/**
 * Create an optional recommendation explainer. Provider failures retain the
 * deterministic reasons already produced by the recommendation service.
 * @param {Object} [options]
 * @param {() => ({url: string, apiKey: string}|null)} [options.getConfig]
 * @param {(url: string, options: Object) => Promise<Response>} [options.fetchImpl]
 * @param {Object} [options.circuitBreaker]
 * @param {number} [options.requestTimeoutMs]
 * @param {Object} [options.retryOptions]
 * @param {Pick<Console, "warn">} [options.logger]
 * @returns {(recommendations: Array<{cuisine: string, reason: string}>) => Promise<Array<{cuisine: string, reason: string}>>}
 */
export function createRecommendationExplainer({
    getConfig = readProviderConfig,
    fetchImpl = (...args) => globalThis.fetch(...args),
    circuitBreaker = createCircuitBreaker(),
    requestTimeoutMs = REQUEST_TIMEOUT_MS,
    retryOptions = {},
    logger = console,
} = {}) {
    if (!Number.isFinite(requestTimeoutMs) || requestTimeoutMs < 1) {
        throw new RangeError("requestTimeoutMs must be a positive number");
    }

    return async function explainRecommendations(recommendations) {
        let config;
        try {
            config = getConfig();
        } catch (error) {
            if (!(error instanceof ExplainerConfigurationError)) {
                throw error;
            }
            logger.warn(
                "Recommendation explainer is not configured; using deterministic reasons.",
                error.message
            );
            return recommendations;
        }

        if (!config) {
            return recommendations;
        }

        try {
            return await circuitBreaker.execute(() =>
                retryWithBackoff(
                    () => requestProviderExplanations({
                        config,
                        recommendations,
                        fetchImpl,
                        timeoutMs: requestTimeoutMs,
                    }),
                    {
                        maxAttempts: 2,
                        baseDelayMs: 100,
                        maxDelayMs: 250,
                        shouldRetry: error => error.retryable === true,
                        ...retryOptions,
                    }
                )
            );
        } catch (error) {
            if (
                !(error instanceof ExplainerProviderError) &&
                !(error instanceof CircuitBreakerOpenError)
            ) {
                throw error;
            }
            logger.warn(
                "Recommendation explainer unavailable; using deterministic reasons.",
                error.message
            );
            return recommendations;
        }
    };
}

export const explainRecommendations = createRecommendationExplainer();
