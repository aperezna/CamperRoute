import { describe, expect, it, vi } from "vitest";
import { createVehicleUseCase, listVehiclesUseCase } from "../../src/application/vehicles";
import { createRouteUseCase, listRoutesUseCase } from "../../src/application/routes";

describe("vehicle use cases", () => {
  it("lists vehicles for the authenticated user", async () => {
    const repository = {
      listByUser: vi.fn().mockResolvedValue([{ id: "vehicle-1", userId: "user-a", name: "Camper" }]),
      create: vi.fn(),
    };

    const result = await listVehiclesUseCase(repository, { userId: "user-a" });

    expect(result).toEqual([{ id: "vehicle-1", userId: "user-a", name: "Camper" }]);
    expect(repository.listByUser).toHaveBeenCalledWith("user-a");
  });

  it("creates a vehicle with the authenticated user id", async () => {
    const repository = {
      listByUser: vi.fn(),
      create: vi.fn().mockResolvedValue({ id: "vehicle-1", userId: "user-a", name: "Camper" }),
    };

    const result = await createVehicleUseCase(repository, { userId: "user-a", name: "Camper" });

    expect(result.userId).toBe("user-a");
    expect(repository.create).toHaveBeenCalledWith("user-a", { name: "Camper" });
  });
});

describe("route use cases", () => {
  it("lists routes for the authenticated user", async () => {
    const repository = {
      listByUser: vi.fn().mockResolvedValue([{ id: "route-1", userId: "user-a", vehicleId: "vehicle-1", name: "Atlantic" }]),
      create: vi.fn(),
      deleteWithSummary: vi.fn(),
    };

    const result = await listRoutesUseCase(repository, { userId: "user-a" });

    expect(result).toEqual([{ id: "route-1", userId: "user-a", vehicleId: "vehicle-1", name: "Atlantic" }]);
    expect(repository.listByUser).toHaveBeenCalledWith("user-a");
  });

  it("creates a route with the authenticated user id", async () => {
    const repository = {
      listByUser: vi.fn(),
      create: vi.fn().mockResolvedValue({ id: "route-1", userId: "user-a", vehicleId: "vehicle-1", name: "Atlantic" }),
      deleteWithSummary: vi.fn(),
    };

    const result = await createRouteUseCase(repository, {
      userId: "user-a",
      vehicleId: "vehicle-1",
      name: "Atlantic",
    });

    expect(result.userId).toBe("user-a");
    expect(repository.create).toHaveBeenCalledWith("user-a", { vehicleId: "vehicle-1", name: "Atlantic" });
  });
});
