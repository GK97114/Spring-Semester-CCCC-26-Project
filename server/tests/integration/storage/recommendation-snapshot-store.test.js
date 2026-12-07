import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFileSnapshotStore } from "../../../modules/recommendations/stores/file-store.js";
import { createMemorySnapshotStore } from "../../../modules/recommendations/stores/memory-store.js";
import { createRecommendationSnapshotStore } from "../../../modules/recommendations/snapshot-store.js";

let snapshotDirectory;

beforeEach(async () => {
    snapshotDirectory = await mkdtemp(join(tmpdir(), "recommendation-snapshots-"));
});

afterEach(async () => {
    await rm(snapshotDirectory, { recursive: true, force: true });
});

describe("recommendation snapshot stores", () => {
    it("keeps a snapshot in process memory", async () => {
        const memoryStore = createMemorySnapshotStore();
        const snapshot = { schemaVersion: 1, readModel: { recentMeals: [] } };

        await memoryStore.set("user-1", snapshot);

        await expect(memoryStore.get("user-1")).resolves.toEqual(snapshot);
    });

    it("loads a file snapshot into memory after the store is recreated", async () => {
        const snapshot = { schemaVersion: 1, readModel: { recentMeals: [] } };
        const firstStore = createRecommendationSnapshotStore({
            memoryStore: createMemorySnapshotStore(),
            fileStore: createFileSnapshotStore(snapshotDirectory),
        });
        await firstStore.set("user-1", snapshot);

        const secondMemoryStore = createMemorySnapshotStore();
        const secondStore = createRecommendationSnapshotStore({
            memoryStore: secondMemoryStore,
            fileStore: createFileSnapshotStore(snapshotDirectory),
        });

        await expect(secondStore.get("user-1")).resolves.toEqual(snapshot);
        await expect(secondMemoryStore.get("user-1")).resolves.toEqual(snapshot);
    });

    it("returns null when no file snapshot exists", async () => {
        const fileStore = createFileSnapshotStore(snapshotDirectory);

        await expect(fileStore.get("missing-user")).resolves.toBeNull();
    });
});
