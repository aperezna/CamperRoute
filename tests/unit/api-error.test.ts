import { describe, expect, it } from "vitest";
import { apiError } from "@/app/api/v1/_lib";

describe("API error envelopes", () => {
  it("maps malformed JSON to a 400 validation error", async () => {
    const response = apiError(new SyntaxError("Unexpected token"));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: { code: "VALIDATION_ERROR", message: "Request body must be valid JSON" },
    });
  });
});
