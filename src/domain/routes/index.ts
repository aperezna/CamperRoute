export interface RouteStage {
  id: string;
  stageKm: number;
  orderIndex: number;
}

export function calculateTotalKm(
  stages: readonly RouteStage[],
  kmManualOverride: boolean,
  manualTotalKm: number,
): number {
  if (kmManualOverride) {
    return manualTotalKm;
  }

  let totalKm = 0;
  for (const stage of stages) {
    totalKm += stage.stageKm;
  }
  return totalKm;
}

export function reorderStages(
  stages: readonly RouteStage[],
  orderedStageIds: readonly string[],
): RouteStage[] {
  const stagesById = new Map<string, RouteStage>();

  for (const stage of stages) {
    if (stagesById.has(stage.id)) {
      throw new Error(`Duplicate stage ID: ${stage.id}`);
    }
    stagesById.set(stage.id, stage);
  }

  if (orderedStageIds.length !== stages.length) {
    throw new Error("Missing stage ID");
  }

  const seenIds = new Set<string>();
  const reorderedStages: RouteStage[] = [];

  for (const [position, stageId] of orderedStageIds.entries()) {
    if (seenIds.has(stageId)) {
      throw new Error(`Duplicate stage ID: ${stageId}`);
    }

    const stage = stagesById.get(stageId);
    if (!stage) {
      throw new Error(`Unknown stage ID: ${stageId}`);
    }

    seenIds.add(stageId);
    reorderedStages.push({ ...stage, orderIndex: position + 1 });
  }

  return reorderedStages;
}
