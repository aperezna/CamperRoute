import { NextResponse } from "next/server";
import { z } from "zod";
import { listRoutesUseCase, createRouteUseCase } from "@/application/routes";
import { createRouteRepository } from "@/infrastructure/repositories/route-repository";
import { getSessionOrThrow } from "@/infrastructure/auth/session";
import { apiError } from "../_lib";

const createRouteSchema = z.object({ vehicleId: z.string().uuid(), name: z.string().trim().min(1).max(160) }).strict();
const repository = createRouteRepository();

export async function GET(request: Request) {
  try { const user = await getSessionOrThrow(request); return NextResponse.json({ data: await listRoutesUseCase(repository, user) }); }
  catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try { const user = await getSessionOrThrow(request); const input = createRouteSchema.parse(await request.json()); return NextResponse.json({ data: await createRouteUseCase(repository, { ...user, ...input }) }, { status: 201 }); }
  catch (error) { return apiError(error); }
}
