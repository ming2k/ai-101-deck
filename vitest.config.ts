import { defineConfig } from "vitest/config";

/**
 * Node-only test run: the suites cover the agent proxy contract and the deployment config,
 * neither of which needs a DOM. Keeping the app plugins out of this config makes it fast.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
