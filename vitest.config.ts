import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": resolve(__dirname, "src") } },
  test: {
    environment: "node",
    coverage: {
      provider: "v8",
      thresholds: {
        lines: 80,
        functions: 80,
        statements: 80,
        branches: 80,
        "src/domain/**": { lines: 100, functions: 100, statements: 100, branches: 100 },
      },
      include: ["src/**/*.ts", "src/**/*.tsx"],
      exclude: [
        "src/app/layout.tsx",
        "src/application/index.ts",
        "src/components/index.ts",
        "src/domain/index.ts",
        "src/features/index.ts",
      ],
    },
  },
});
