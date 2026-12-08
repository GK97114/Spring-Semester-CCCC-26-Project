import { describe, expect, it, vi } from "vitest";
import { retryWithBackoff } from "../../shared/resilience/retry.js";

describe("retryWithBackoff", () => {
    it("retries transient errors with capped exponential delays", async () => {
        const wait = vi.fn().mockResolvedValue(undefined);
        const operation = vi.fn()
            .mockRejectedValueOnce(Object.assign(new Error("Temporary"), { retryable: true }))
            .mockRejectedValueOnce(Object.assign(new Error("Temporary"), { retryable: true }))
            .mockResolvedValue("complete");

        await expect(retryWithBackoff(operation, {
            maxAttempts: 3,
            baseDelayMs: 100,
            maxDelayMs: 150,
            shouldRetry: error => error.retryable,
            wait,
        })).resolves.toBe("complete");

        expect(operation).toHaveBeenCalledTimes(3);
        expect(wait.mock.calls).toEqual([[100], [150]]);
    });

    it("does not retry a permanent error", async () => {
        const wait = vi.fn();
        const error = Object.assign(new Error("Invalid credentials"), {
            retryable: false,
        });
        const operation = vi.fn().mockRejectedValue(error);

        await expect(retryWithBackoff(operation, {
            shouldRetry: failure => failure.retryable,
            wait,
        })).rejects.toBe(error);

        expect(operation).toHaveBeenCalledTimes(1);
        expect(wait).not.toHaveBeenCalled();
    });
});
