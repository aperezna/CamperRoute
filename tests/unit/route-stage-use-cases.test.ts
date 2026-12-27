import { describe, expect, it, vi } from "vitest";
import { createStageUseCase, reorderStageUseCase, updateStageUseCase } from "../../src/application/stages";
import { deleteRouteUseCase } from "../../src/application/routes";
import type { StageRepository } from "../../src/application/ports/stages";
import type { RouteRepository } from "../../src/application/ports/routes";

const user = { userId: "user-1" };
const stage = { id: "stage-1", userId: "user-1", routeId: "route-1", orderIndex: 1, city: "A", country: "AR", lat: 0, lng: 0, stageKm: "250" };

describe("D2 route stage use cases", () => {
  it("derives stage operations from the authenticated user", async () => {
    const repository: StageRepository = {
      listByRoute: vi.fn(), create: vi.fn().mockResolvedValue(stage), update: vi.fn().mockResolvedValue(stage), reorder: vi.fn().mockResolvedValue([stage]),
    };
    await expect(createStageUseCase(repository, user, "route-1", { city: "A", country: "AR", lat: 0, lng: 0, stageKm: "250" })).resolves.toEqual(stage);
    await expect(updateStageUseCase(repository, user, "route-1", "stage-1", { stageKm: "200" })).resolves.toEqual(stage);
    await expect(reorderStageUseCase(repository, user, "route-1", "stage-1", 1)).resolves.toEqual([stage]);
    expect(repository.create).toHaveBeenCalledWith("user-1", "route-1", expect.any(Object));
    expect(repository.update).toHaveBeenCalledWith("user-1", "route-1", "stage-1", { stageKm: "200" });
  });

  it("requires explicit confirmation before route deletion", async () => {
    const repository: RouteRepository = { listByUser: vi.fn(), create: vi.fn(), deleteWithSummary: vi.fn() };
    await expect(deleteRouteUseCase(repository, user, "route-1", false)).rejects.toThrow("requires confirmation");
    expect(repository.deleteWithSummary).not.toHaveBeenCalled();
  });
});
