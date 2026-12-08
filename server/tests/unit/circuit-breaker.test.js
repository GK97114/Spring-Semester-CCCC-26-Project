import { describe, expect, it, vi } from "vitest";
import {
    CIRCUIT_BREAKER_STATES,
    CircuitBreakerOpenError,
    createCircuitBreaker,
} from "../../shared/resilience/circuit-breaker.js";

describe("circuit breaker", () => {
    it("opens after consecutive failures and closes after a successful half-open probe", async () => {
        let currentTime = 0;
        const breaker = createCircuitBreaker({
            failureThreshold: 2,
            resetTimeoutMs: 1_000,
            now: () => currentTime,
        });
        const failure = new Error("Provider unavailable");

        await expect(breaker.execute(() => Promise.reject(failure)))
            .rejects.toBe(failure);
        await expect(breaker.execute(() => Promise.reject(failure)))
            .rejects.toBe(failure);
        expect(breaker.getState()).toBe(CIRCUIT_BREAKER_STATES.OPEN);

        const blockedOperation = vi.fn();
        await expect(breaker.execute(blockedOperation))
            .rejects.toBeInstanceOf(CircuitBreakerOpenError);
        expect(blockedOperation).not.toHaveBeenCalled();

        currentTime = 1_000;
        await expect(breaker.execute(() => Promise.resolve("recovered")))
            .resolves.toBe("recovered");
        expect(breaker.getState()).toBe(CIRCUIT_BREAKER_STATES.CLOSED);
    });

    it("allows only one half-open probe and closes after that probe succeeds", async () => {
        let currentTime = 0;
        const breaker = createCircuitBreaker({
            failureThreshold: 1,
            resetTimeoutMs: 100,
            now: () => currentTime,
        });
        await expect(breaker.execute(() => Promise.reject(new Error("Offline"))))
            .rejects.toThrow("Offline");

        currentTime = 100;
        let finishProbe;
        const probe = breaker.execute(() => new Promise(resolve => {
            finishProbe = resolve;
        }));
        const blockedOperation = vi.fn();

        expect(breaker.getState()).toBe(CIRCUIT_BREAKER_STATES.HALF_OPEN);
        await expect(breaker.execute(blockedOperation))
            .rejects.toBeInstanceOf(CircuitBreakerOpenError);
        expect(blockedOperation).not.toHaveBeenCalled();

        finishProbe("healthy");
        await expect(probe).resolves.toBe("healthy");
        expect(breaker.getState()).toBe(CIRCUIT_BREAKER_STATES.CLOSED);
    });

    it("reopens after a failed half-open probe", async () => {
        let currentTime = 0;
        const breaker = createCircuitBreaker({
            failureThreshold: 1,
            resetTimeoutMs: 100,
            now: () => currentTime,
        });
        await expect(breaker.execute(() => Promise.reject(new Error("Offline"))))
            .rejects.toThrow("Offline");

        currentTime = 100;
        await expect(breaker.execute(() => Promise.reject(new Error("Still offline"))))
            .rejects.toThrow("Still offline");
        expect(breaker.getState()).toBe(CIRCUIT_BREAKER_STATES.OPEN);
    });
});
