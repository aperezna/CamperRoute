import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { UnauthorizedError } from "@/infrastructure/auth/session";

export function apiError(error: unknown): NextResponse {
  if (error instanceof SyntaxError) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be valid JSON" } }, { status: 400 });
  if (error instanceof ZodError) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request validation failed", details: error.flatten() } }, { status: 400 });
  if (error instanceof UnauthorizedError) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Authentication required" } }, { status: 401 });
  const known = error as { code?: string; message?: string };
  if (known.code === "ROUTE_VEHICLE_NOT_FOUND" || known.code === "POI_ASSOCIATION_NOT_FOUND" || known.code === "ROUTE_NOT_FOUND" || known.code === "POI_NOT_FOUND") {
    return NextResponse.json({ error: { code: known.code, message: known.message ?? "Resource not found" } }, { status: 404 });
  }
  if (known.code === "POI_VALIDATION_ERROR") return NextResponse.json({ error: { code: known.code, message: known.message ?? "Validation failed" } }, { status: 400 });
  console.error("Unhandled API error", error);
  return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } }, { status: 500 });
}
