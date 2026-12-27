export const poiStatuses = ["visited", "wishlist"] as const;
export type PoiStatus = (typeof poiStatuses)[number];

export const poiVerdicts = ["would_return", "neutral", "avoid"] as const;
export type PoiVerdict = (typeof poiVerdicts)[number];

export type Poi = {
  id: string;
  userId: string;
  routeId: string | null;
  stageId: string | null;
  name: string;
  status: PoiStatus;
  category: string;
  lat: number;
  lng: number;
  city: string | null;
  country: string | null;
  rating: string | null;
  verdict: PoiVerdict | null;
  observations: string | null;
  tags: unknown;
  externalLinks: unknown;
};

export type CreatePoiInput = {
  routeId?: string | null;
  stageId?: string | null;
  name: string;
  status: PoiStatus;
  category: string;
  lat: number;
  lng: number;
  city?: string | null;
  country?: string | null;
  rating?: string | null;
  verdict?: PoiVerdict | null;
  observations?: string | null;
  tags?: unknown;
  externalLinks?: unknown;
};

export type UpdatePoiInput = Partial<CreatePoiInput>;

export class PoiNotFoundError extends Error {
  readonly code = "POI_NOT_FOUND" as const;

  constructor() {
    super("POI not found");
    this.name = "PoiNotFoundError";
  }
}

export class PoiAssociationNotFoundError extends Error {
  readonly code = "POI_ASSOCIATION_NOT_FOUND" as const;

  constructor() {
    super("Route or stage not found");
    this.name = "PoiAssociationNotFoundError";
  }
}

export class PoiValidationError extends Error {
  readonly code = "POI_VALIDATION_ERROR" as const;

  constructor(message: string) {
    super(message);
    this.name = "PoiValidationError";
  }
}

export type PoiRepository = {
  listByUser: (userId: string, status?: PoiStatus) => Promise<Poi[]>;
  create: (userId: string, input: CreatePoiInput) => Promise<Poi>;
  update: (userId: string, poiId: string, input: UpdatePoiInput) => Promise<Poi>;
  delete: (userId: string, poiId: string) => Promise<void>;
};
