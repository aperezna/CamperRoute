import type { AuthenticatedUser } from "./vehicles";
import type { CreatePoiInput, Poi, PoiRepository, PoiStatus, UpdatePoiInput } from "./ports/pois";

export function listPoisUseCase(repository: PoiRepository, user: AuthenticatedUser, status?: PoiStatus): Promise<Poi[]> {
  return repository.listByUser(user.userId, status);
}

export function createPoiUseCase(repository: PoiRepository, user: AuthenticatedUser, input: CreatePoiInput): Promise<Poi> {
  return repository.create(user.userId, input);
}

export function updatePoiUseCase(repository: PoiRepository, user: AuthenticatedUser, poiId: string, input: UpdatePoiInput): Promise<Poi> {
  return repository.update(user.userId, poiId, input);
}

export function deletePoiUseCase(repository: PoiRepository, user: AuthenticatedUser, poiId: string): Promise<void> {
  return repository.delete(user.userId, poiId);
}
