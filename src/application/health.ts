export type DatabaseCheck = () => Promise<void>;

export function createHealthHandler(check: DatabaseCheck) {
  return async function GET() {
    try {
      await check();
      return Response.json({ data: { status: "ok", db: "up" } });
    } catch {
      return Response.json(
        { error: { code: "DB_UNAVAILABLE", message: "Database unavailable" } },
        { status: 503 },
      );
    }
  };
}
