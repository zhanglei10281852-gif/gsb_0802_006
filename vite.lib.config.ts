import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import UnoCSS from "unocss/vite";
import dts from "vite-plugin-dts";
import { fileURLToPath, URL } from "node:url";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [
    vue(),
    UnoCSS(),
    dts({
      include: ["src/**/*.ts", "src/**/*.vue"],
      exclude: [
        "src/**/*.test.ts",
        "src/**/*.spec.ts",
        "src/main.ts",
        "src/App.vue",
        "src/counter.ts",
        "src/test-setup.ts",
        "src/lib-entry.ts",
      ],
      outDir: "dist",
      staticImport: true,
      insertTypesEntry: true,
      tsconfigPath: "./tsconfig.json",
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  publicDir: false,
  build: {
    outDir: "dist",
    sourcemap: true,
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: resolve(__dirname, "src/lib-entry.ts"),
      name: "NexaUI",
      formats: ["es", "umd"],
      fileName: (format) =>
        format === "es" ? "nexa-ui.js" : `nexa-ui.${format}.cjs`,
    },
    rollupOptions: {
      external: ["vue", "@vueuse/motion"],
      output: {
        globals: {
          vue: "Vue",
          "@vueuse/motion": "VueUseMotion",
        },
        exports: "named",
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === "style.css") return "style.css";
          return assetInfo.name as string;
        },
      },
    },
  },
});
