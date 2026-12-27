import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function readDatabaseUrlFromEnvFile(fileName: string): string | undefined {
  const filePath = resolve(process.cwd(), fileName);
  if (!existsSync(filePath)) return undefined;

  const line = readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .map((candidate) => candidate.replace(/^\uFEFF/, ""))
    .find((candidate) => candidate.startsWith("DATABASE_URL="));
  if (!line) return undefined;

  return line.slice("DATABASE_URL=".length).trim().replace(/^(["'])(.*)\1$/, "$2");
}

const databaseUrl = process.env.DATABASE_URL
  ?? readDatabaseUrlFromEnvFile(".env.test.local")
  ?? readDatabaseUrlFromEnvFile(".env.test")
  ?? readDatabaseUrlFromEnvFile(".env.local")
  ?? readDatabaseUrlFromEnvFile(".env");

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for integration tests");
}

process.env.DATABASE_URL = databaseUrl;
