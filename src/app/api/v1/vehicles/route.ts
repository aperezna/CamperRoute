import { NextResponse } from "next/server";
import { z } from "zod";
import { listVehiclesUseCase, createVehicleUseCase } from "@/application/vehicles";
import { createVehicleRepository } from "@/infrastructure/repositories/vehicle-repository";
import { getSessionOrThrow } from "@/infrastructure/auth/session";
import { apiError } from "../_lib";

const createVehicleSchema = z.object({ name: z.string().trim().min(1).max(120) }).strict();
const repository = createVehicleRepository();

export async function GET(request: Request) {
  try { const user = await getSessionOrThrow(request); return NextResponse.json({ data: await listVehiclesUseCase(repository, user) }); }
  catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try { const user = await getSessionOrThrow(request); const input = createVehicleSchema.parse(await request.json()); return NextResponse.json({ data: await createVehicleUseCase(repository, { ...user, ...input }) }, { status: 201 }); }
  catch (error) { return apiError(error); }
}
