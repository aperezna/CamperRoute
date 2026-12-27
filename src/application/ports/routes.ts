export type Route = {
  id: string;
  userId: string;
  vehicleId: string;
  name: string;
};

export type CreateRouteInput = {
  vehicleId: string;
  name: string;
};

export class RouteVehicleNotFoundError extends Error {
  readonly code = "ROUTE_VEHICLE_NOT_FOUND" as const;

  constructor() {
    super("Vehicle not found");
    this.name = "RouteVehicleNotFoundError";
  }
}

export type RouteRepository = {
  listByUser: (userId: string) => Promise<Route[]>;
  create: (userId: string, input: CreateRouteInput) => Promise<Route>;
};
