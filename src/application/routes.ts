import type { CreateRouteInput, Route, RouteRepository } from "./ports/routes";
import type { AuthenticatedUser } from "./vehicles";

export async function listRoutesUseCase(
  repository: RouteRepository,
  user: AuthenticatedUser,
): Promise<Route[]> {
  return repository.listByUser(user.userId);
}

export async function createRouteUseCase(
  repository: RouteRepository,
  input: AuthenticatedUser & CreateRouteInput,
): Promise<Route> {
  return repository.create(input.userId, {
    vehicleId: input.vehicleId,
    name: input.name,
  });
}
