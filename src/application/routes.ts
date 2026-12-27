import type { CreateRouteInput, Route, RouteDeletionSummary, RouteRepository } from "./ports/routes";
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

export async function deleteRouteUseCase(
  repository: RouteRepository,
  user: AuthenticatedUser,
  routeId: string,
  confirmed: boolean,
  deletePois = false,
): Promise<RouteDeletionSummary> {
  if (!confirmed) throw new Error("Route deletion requires confirmation");
  return repository.deleteWithSummary(user.userId, routeId, deletePois);
}
