import { afterEach, describe, expect, it, vi } from "vitest";
import { createMeal } from "../services/api";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("createMeal API request", () => {
    it("sends the browser time zone for backend date defaults", async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue({}),
        });
        vi.stubGlobal("fetch", fetchMock);
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

        await createMeal({ meal_name: "Tacos", cuisine: "Mexican" });

        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringContaining("/meals"),
            expect.objectContaining({
                credentials: "include",
                headers: expect.objectContaining({
                    "Content-Type": "application/json",
                    "X-Client-Time-Zone": timeZone,
                }),
            })
        );
    });
});
