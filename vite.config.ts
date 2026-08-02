import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import unocss from "unocss/vite";
import dts from "vite-plugin-dts";

// Nexa UI uses a single Vite config for two jobs:
//   - `vite` / `vite build` with LIB=1  -> build the tree-shakeable component library (dist/)
//   - `vite` (dev, default)             -> serve the local component preview (index.html)
// The `@/*` alias mirrors tsconfig so component sources resolve identically in
// dev, test, build and type-check.
const isLib = process.env.LIB === "1" || process.env.NODE_ENV === "production";

export default defineConfig({
  // In library mode do NOT copy public/ (e.g. vite.svg) into dist — that folder
  // only serves the local preview. The published package must contain solely the
  // built library artifacts. The preview build keeps the default public dir.
  publicDir: isLib ? false : "public",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [
    vue(),
    unocss(),
    // Emit .d.ts only for the library build so consumers get types.
    ...(isLib
      ? [
          dts({
            include: ["src"],
            exclude: ["src/**/*.test.ts", "src/main.ts", "src/App.vue"],
            rollupTypes: true,
          }),
        ]
      : []),
  ],
  server: {
    port: 3000,
    strictPort: false,
  },
  build: isLib
    ? {
        lib: {
          entry: fileURLToPath(new URL("./src/index.ts", import.meta.url)),
          name: "NexaUI",
          fileName: "nexa-ui",
          formats: ["es", "umd"],
        },
        rollupOptions: {
          // Do not bundle peer/runtime deps into the library.
          external: ["vue", "@vueuse/motion"],
          output: {
            globals: {
              vue: "Vue",
              "@vueuse/motion": "VueUseMotion",
            },
            assetFileNames: (assetInfo) =>
              assetInfo.name === "style.css"
                ? "nexa-ui.css"
                : (assetInfo.name ?? "asset"),
          },
        },
      }
    : {
        outDir: "dist-preview",
      },
});
