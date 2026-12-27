import type { CreateStageInput, Stage, StageRepository, UpdateStageInput } from "./ports/stages";
import type { AuthenticatedUser } from "./vehicles";

export function listStagesUseCase(repository: StageRepository, user: AuthenticatedUser, routeId: string): Promise<Stage[]> {
  return repository.listByRoute(user.userId, routeId);
}

export function createStageUseCase(
  repository: StageRepository,
  user: AuthenticatedUser,
  routeId: string,
  input: CreateStageInput,
): Promise<Stage> {
  return repository.create(user.userId, routeId, input);
}

export function updateStageUseCase(
  repository: StageRepository,
  user: AuthenticatedUser,
  routeId: string,
  stageId: string,
  input: UpdateStageInput,
): Promise<Stage> {
  return repository.update(user.userId, routeId, stageId, input);
}

export function reorderStageUseCase(
  repository: StageRepository,
  user: AuthenticatedUser,
  routeId: string,
  stageId: string,
  orderIndex: number,
): Promise<Stage[]> {
  return repository.reorder(user.userId, routeId, stageId, orderIndex);
}
