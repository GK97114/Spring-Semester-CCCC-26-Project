import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCircuitBreaker } from "../../shared/resilience/circuit-breaker.js";
import { createRecommendationExplainer } from "../../modules/recommendations/explainer.js";

const deterministicRecommendations = [
    { cuisine: "Thai", reason: "A different cuisine to try!" },
    { cuisine: "Indian", reason: "You haven't tried this cuisine yet, give it a try!" },
];

describe("recommendation explainer", () => {
    let fetchMock;
    let logger;

    beforeEach(() => {
        vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "");
        vi.stubEnv("RECOMMENDATION_EXPLAINER_API_KEY", "");
        fetchMock = vi.fn();
        logger = { warn: vi.fn() };
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllEnvs();
        vi.restoreAllMocks();
    });

    function createExplainer(options = {}) {
        return createRecommendationExplainer({
            fetchImpl: fetchMock,
            logger,
            ...options,
        });
    }

    it("uses deterministic explanations without configured credentials", async () => {
        const explainer = createExplainer();

        await expect(explainer(deterministicRecommendations))
            .resolves.toBe(deterministicRecommendations);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("falls back when only part of the provider credentials are configured", async () => {
        vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "https://explainer.example.test/reasons");

        await expect(createExplainer()(deterministicRecommendations))
            .resolves.toBe(deterministicRecommendations);
        expect(fetchMock).not.toHaveBeenCalled();
        expect(logger.warn).toHaveBeenCalled();
    });

    it("sends only selected cuisines and applies valid provider explanations", async () => {
        vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "https://explainer.example.test/reasons");
        vi.stubEnv("RECOMMENDATION_EXPLAINER_API_KEY", "configured-test-key");
        fetchMock.mockResolvedValue({
            ok: true,
            status: 200,
            json: vi.fn().mockResolvedValue({
                explanations: [
                    { cuisine: "Thai", reason: "A bright, aromatic choice." },
                    { cuisine: "Indian", reason: "Explore a range of spices." },
                ],
            }),
        });

        const recommendations = await createExplainer()(deterministicRecommendations);

        expect(fetchMock).toHaveBeenCalledWith(
            "https://explainer.example.test/reasons",
            expect.objectContaining({
                method: "POST",
                headers: expect.objectContaining({
                    Authorization: "Bearer configured-test-key",
                }),
                body: JSON.stringify({ cuisines: ["Thai", "Indian"] }),
            })
        );
        expect(recommendations).toEqual([
            { cuisine: "Thai", reason: "A bright, aromatic choice." },
            { cuisine: "Indian", reason: "Explore a range of spices." },
        ]);
    });

    it("retries a transient provider failure and then succeeds", async () => {
        vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "https://explainer.example.test/reasons");
        vi.stubEnv("RECOMMENDATION_EXPLAINER_API_KEY", "configured-test-key");
        fetchMock
            .mockRejectedValueOnce(new TypeError("fetch failed"))
            .mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: vi.fn().mockResolvedValue({
                    explanations: [
                        { cuisine: "Thai", reason: "A bright, aromatic choice." },
                        { cuisine: "Indian", reason: "Explore a range of spices." },
                    ],
                }),
            });

        const recommendations = await createExplainer({
            retryOptions: { baseDelayMs: 0, maxDelayMs: 0 },
        })(deterministicRecommendations);

        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(recommendations[0].reason).toBe("A bright, aromatic choice.");
    });

    it("times out a provider request and keeps deterministic explanations", async () => {
        vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "https://explainer.example.test/reasons");
        vi.stubEnv("RECOMMENDATION_EXPLAINER_API_KEY", "configured-test-key");
        vi.useFakeTimers();
        fetchMock.mockImplementation((url, { signal }) => new Promise((resolve, reject) => {
            signal.addEventListener("abort", () => reject(new Error("aborted")));
        }));

        const response = createExplainer({
            requestTimeoutMs: 5,
            retryOptions: { maxAttempts: 1 },
        })(deterministicRecommendations);
        await vi.advanceTimersByTimeAsync(5);

        await expect(response).resolves.toBe(deterministicRecommendations);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(logger.warn).toHaveBeenCalled();
    });

    it("falls back when the circuit is open and does not call the provider", async () => {
        vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "https://explainer.example.test/reasons");
        vi.stubEnv("RECOMMENDATION_EXPLAINER_API_KEY", "configured-test-key");
        const circuitBreaker = createCircuitBreaker({
            failureThreshold: 1,
            resetTimeoutMs: 1_000,
        });
        fetchMock.mockRejectedValue(new TypeError("fetch failed"));
        const explainer = createExplainer({
            circuitBreaker,
            retryOptions: { maxAttempts: 1 },
        });

        await expect(explainer(deterministicRecommendations))
            .resolves.toBe(deterministicRecommendations);
        await expect(explainer(deterministicRecommendations))
            .resolves.toBe(deterministicRecommendations);

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(logger.warn).toHaveBeenCalledTimes(2);
    });

    it("rejects provider output that attempts to replace selected cuisines", async () => {
        vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "https://explainer.example.test/reasons");
        vi.stubEnv("RECOMMENDATION_EXPLAINER_API_KEY", "configured-test-key");
        fetchMock.mockResolvedValue({
            ok: true,
            status: 200,
            json: vi.fn().mockResolvedValue({
                explanations: [
                    { cuisine: "Pizza", reason: "Try this." },
                    { cuisine: "Indian", reason: "Try this." },
                ],
            }),
        });

        await expect(createExplainer()(deterministicRecommendations))
            .resolves.toBe(deterministicRecommendations);
        expect(logger.warn).toHaveBeenCalled();
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("does not retry a permanent provider response such as unauthorized", async () => {
        vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "https://explainer.example.test/reasons");
        vi.stubEnv("RECOMMENDATION_EXPLAINER_API_KEY", "configured-test-key");
        fetchMock.mockResolvedValue({
            ok: false,
            status: 401,
            json: vi.fn(),
        });

        await expect(createExplainer()(deterministicRecommendations))
            .resolves.toBe(deterministicRecommendations);

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("does not send credentials to a non-local HTTP endpoint", async () => {
        vi.stubEnv("RECOMMENDATION_EXPLAINER_URL", "http://explainer.example.test/reasons");
        vi.stubEnv("RECOMMENDATION_EXPLAINER_API_KEY", "configured-test-key");

        await expect(createExplainer()(deterministicRecommendations))
            .resolves.toBe(deterministicRecommendations);

        expect(fetchMock).not.toHaveBeenCalled();
        expect(logger.warn).toHaveBeenCalled();
    });
});
