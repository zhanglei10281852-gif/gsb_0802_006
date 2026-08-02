import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";

// Component tests use @testing-library/vue, which needs a DOM (jsdom) and the
// same `@/*` alias the components import with. Kept in a dedicated config so a
// `vitest run` in a clean checkout reproduces the same result as CI.
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.ts"],
    clearMocks: true,
  },
});
