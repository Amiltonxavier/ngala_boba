import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: ["**/*.test.tsx", "node_modules/**"],
  },
});
