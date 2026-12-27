import { describe, expect, it, vi } from "vitest";
import { createPoiUseCase, deletePoiUseCase, listPoisUseCase, updatePoiUseCase } from "../../src/application/pois";
import type { PoiRepository } from "../../src/application/ports/pois";

const user = { userId: "user-1" };
const poi = { id: "poi-1", userId: "user-1", routeId: null, stageId: null, name: "Park", status: "wishlist" as const, category: "nature", lat: -34.6, lng: -58.4, city: null, country: "AR", rating: null, verdict: null, observations: null, tags: null, externalLinks: null };

describe("D4 POI use cases", () => {
  it("always scopes CRUD operations to the authenticated user", async () => {
    const repository: PoiRepository = {
      listByUser: vi.fn().mockResolvedValue([poi]), create: vi.fn().mockResolvedValue(poi), update: vi.fn().mockResolvedValue(poi), delete: vi.fn().mockResolvedValue(undefined),
    };
    await expect(listPoisUseCase(repository, user, "wishlist")).resolves.toEqual([poi]);
    await createPoiUseCase(repository, user, { name: "Park", status: "wishlist", category: "nature", lat: 0, lng: 0 });
    await updatePoiUseCase(repository, user, "poi-1", { rating: "5" });
    await deletePoiUseCase(repository, user, "poi-1");
    expect(repository.listByUser).toHaveBeenCalledWith("user-1", "wishlist");
    expect(repository.create).toHaveBeenCalledWith("user-1", expect.any(Object));
    expect(repository.update).toHaveBeenCalledWith("user-1", "poi-1", { rating: "5" });
    expect(repository.delete).toHaveBeenCalledWith("user-1", "poi-1");
  });
});
