import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../modules/identity/repository.js", () => ({
    insertUser: vi.fn(),
}));

import { insertUser } from "../../modules/identity/repository.js";
import { getOrCreateUser } from "../../modules/identity/service.js";

beforeEach(() => {
    vi.clearAllMocks();
});

describe("identity service", () => {
    it("returns an existing session ID without inserting a user", async () => {
        await expect(getOrCreateUser("existing-user-id")).resolves.toBe(
            "existing-user-id"
        );
        expect(insertUser).not.toHaveBeenCalled();
    });

    it("generates and persists a user ID when there is no session ID", async () => {
        const userId = await getOrCreateUser(undefined);

        expect(userId).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
        );
        expect(insertUser).toHaveBeenCalledWith(userId);
    });
});
