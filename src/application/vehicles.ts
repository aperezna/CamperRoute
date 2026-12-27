import type { CreateVehicleInput, Vehicle, VehicleRepository } from "./ports/vehicles";

export type AuthenticatedUser = { userId: string };

export async function listVehiclesUseCase(
  repository: VehicleRepository,
  user: AuthenticatedUser,
): Promise<Vehicle[]> {
  return repository.listByUser(user.userId);
}

export async function createVehicleUseCase(
  repository: VehicleRepository,
  input: AuthenticatedUser & CreateVehicleInput,
): Promise<Vehicle> {
  return repository.create(input.userId, { name: input.name });
}
