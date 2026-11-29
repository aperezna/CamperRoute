import { createHealthHandler } from "@/application/health";
import { checkDatabase } from "@/infrastructure/db";

export const GET = createHealthHandler(checkDatabase);
