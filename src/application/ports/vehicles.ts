export type Vehicle = {
  id: string;
  userId: string;
  name: string;
};

export type CreateVehicleInput = {
  name: string;
};

export type VehicleRepository = {
  listByUser: (userId: string) => Promise<Vehicle[]>;
  create: (userId: string, input: CreateVehicleInput) => Promise<Vehicle>;
};
