export type Stage = {
  id: string;
  userId: string;
  routeId: string;
  orderIndex: number;
  city: string;
  country: string;
  lat: number;
  lng: number;
  stageKm: string;
};

export type CreateStageInput = Omit<Stage, "id" | "userId" | "routeId" | "orderIndex">;
export type UpdateStageInput = Partial<Pick<Stage, "city" | "country" | "lat" | "lng" | "stageKm">>;

export class StageRouteNotFoundError extends Error {
  readonly code = "STAGE_ROUTE_NOT_FOUND" as const;

  constructor() {
    super("Route not found");
    this.name = "StageRouteNotFoundError";
  }
}

export class StageNotFoundError extends Error {
  readonly code = "STAGE_NOT_FOUND" as const;

  constructor() {
    super("Stage not found");
    this.name = "StageNotFoundError";
  }
}

export class InvalidStageOrderError extends Error {
  readonly code = "INVALID_STAGE_ORDER" as const;

  constructor() {
    super("Stage order must be within the route stages");
    this.name = "InvalidStageOrderError";
  }
}

export type StageRepository = {
  listByRoute: (userId: string, routeId: string) => Promise<Stage[]>;
  create: (userId: string, routeId: string, input: CreateStageInput) => Promise<Stage>;
  update: (userId: string, routeId: string, stageId: string, input: UpdateStageInput) => Promise<Stage>;
  reorder: (userId: string, routeId: string, stageId: string, orderIndex: number) => Promise<Stage[]>;
};
