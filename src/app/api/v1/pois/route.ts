import { NextResponse } from "next/server";
import { z } from "zod";
import { listPoisUseCase, createPoiUseCase } from "@/application/pois";
import { createPoiRepository } from "@/infrastructure/repositories/poi-repository";
import { getSessionOrThrow } from "@/infrastructure/auth/session";
import { apiError } from "../_lib";

const createPoiSchema = z.object({ routeId: z.string().uuid().nullable().optional(), stageId: z.string().uuid().nullable().optional(), name: z.string().trim().min(1).max(160), status: z.enum(["visited", "wishlist"]), category: z.string().trim().min(1).max(80), lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180), city: z.string().trim().max(120).nullable().optional(), country: z.string().trim().max(120).nullable().optional(), rating: z.string().trim().nullable().optional(), verdict: z.enum(["would_return", "neutral", "avoid"]).nullable().optional(), observations: z.string().nullable().optional(), tags: z.unknown().optional(), externalLinks: z.unknown().optional() }).strict();
const repository = createPoiRepository();

export async function GET(request: Request) {
  try { const user = await getSessionOrThrow(request); const status = new URL(request.url).searchParams.get("status"); const parsedStatus = status === null ? undefined : z.enum(["visited", "wishlist"]).parse(status); return NextResponse.json({ data: await listPoisUseCase(repository, user, parsedStatus) }); }
  catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try { const user = await getSessionOrThrow(request); const input = createPoiSchema.parse(await request.json()); return NextResponse.json({ data: await createPoiUseCase(repository, user, input) }, { status: 201 }); }
  catch (error) { return apiError(error); }
}
