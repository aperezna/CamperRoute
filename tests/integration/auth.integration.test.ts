import { afterAll, beforeAll, describe, expect, it } from "vitest";

const databaseUrl = process.env.DATABASE_URL ?? "postgresql://camperroute:local-development-only@127.0.0.1:5432/camperroute";
const email = `auth-integration-${crypto.randomUUID()}@example.test`;
const password = "correct-horse-battery";
const testEmails = new Set([email]);

let postAuth: typeof import("../../src/app/api/auth/[...all]/route").POST;
let pool: typeof import("../../src/infrastructure/db").pool;

async function userCount(targetEmail: string): Promise<number> {
  const result = await pool.query("select count(*)::int as count from \"user\" where email = $1", [targetEmail]);
  return result.rows[0].count;
}

async function authRequest(path: string, body: Record<string, string>, source: string): Promise<Response> {
  return postAuth(new Request(`http://localhost:3000/api/auth/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": source,
    },
    body: JSON.stringify(body),
  }));
}

describe("public Better Auth route against PostgreSQL", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = databaseUrl;
    ({ POST: postAuth } = await import("../../src/app/api/auth/[...all]/route"));
    ({ pool } = await import("../../src/infrastructure/db"));
    await pool.query("select 1");
  });

  afterAll(async () => {
    for (const testEmail of testEmails) {
      await pool.query("delete from \"user\" where email = $1", [testEmail]);
    }
  });

  it("signs up through the public handler and persists the user", async () => {
    const response = await authRequest("sign-up/email", {
      name: "Integration User",
      email,
      password,
    }, `signup-${crypto.randomUUID()}`);

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(response.headers.get("set-cookie")).toMatch(/SameSite=Lax/i);
    expect(await userCount(email)).toBe(1);
  });

  it("signs in through the public handler and returns a secured session cookie", async () => {
    const response = await authRequest("sign-in/email", { email, password }, `signin-${crypto.randomUUID()}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toHaveProperty("token");
    expect(response.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(response.headers.get("set-cookie")).toMatch(/SameSite=Lax/i);
  });

  it("rejects a password shorter than eight characters without persisting a user", async () => {
    const shortEmail = `auth-short-${crypto.randomUUID()}@example.test`;
    testEmails.add(shortEmail);
    const before = await userCount(shortEmail);
    const response = await authRequest("sign-up/email", {
      name: "Short Password",
      email: shortEmail,
      password: "short",
    }, `short-${crypto.randomUUID()}`);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: expect.any(String),
      message: expect.any(String),
    });
    expect(await userCount(shortEmail)).toBe(before);
  });

  it("rejects a duplicate email without creating another user", async () => {
    const before = await userCount(email);
    const response = await authRequest("sign-up/email", {
      name: "Duplicate User",
      email,
      password,
    }, `duplicate-${crypto.randomUUID()}`);

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      code: expect.any(String),
      message: expect.any(String),
    });
    expect(await userCount(email)).toBe(before);
  });
});
