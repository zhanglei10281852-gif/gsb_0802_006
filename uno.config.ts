import {
  defineConfig,
  presetUno,
  presetIcons,
  transformerDirectives,
} from "unocss";

// Color tokens mirror src/styles/variables.css. They are declared here (not only
// as CSS variables) so UnoCSS can generate utilities like `bg-primary-600`,
// `text-surface-500`, `ring-surface-200`, etc. that the components rely on.
const primary = {
  50: "#f5f3ff",
  100: "#ede9fe",
  200: "#ddd6fe",
  300: "#c4b5fd",
  400: "#a78bfa",
  500: "#8b5cf6",
  600: "#7c3aed",
  700: "#6d28d9",
  800: "#5b21b6",
  900: "#4c1d95",
};

const surface = {
  0: "#ffffff",
  50: "#f8fafc",
  100: "#f1f5f9",
  200: "#e2e8f0",
  300: "#cbd5e1",
  400: "#94a3b8",
  500: "#64748b",
  600: "#475569",
  700: "#334155",
  800: "#1e293b",
  900: "#0f172a",
};

const success = { 50: "#f0fdf4", 100: "#dcfce7", 500: "#22c55e", 600: "#16a34a", 700: "#15803d" };
const warning = { 50: "#fffbeb", 100: "#fef3c7", 500: "#f59e0b", 600: "#d97706", 700: "#b45309" };
const error = { 50: "#fef2f2", 100: "#fee2e2", 500: "#ef4444", 600: "#dc2626", 700: "#b91c1c" };
const info = { 50: "#eff6ff", 100: "#dbeafe", 500: "#3b82f6", 600: "#2563eb", 700: "#1d4ed8" };

export default defineConfig({
  presets: [
    presetUno(),
    // Icons used across components/App: i-mdi-* and i-carbon-*.
    presetIcons({
      scale: 1.2,
      extraProperties: {
        display: "inline-block",
        "vertical-align": "middle",
      },
    }),
  ],
  transformers: [transformerDirectives()],
  theme: {
    colors: { primary, surface, success, warning, error, info },
    fontFamily: {
      sans: "var(--nexa-font-sans)",
      mono: "var(--nexa-font-mono)",
    },
  },
  // Named transitions/focus rings referenced as classes in component templates.
  shortcuts: {
    "nexa-transition": "transition-all duration-250 ease-in-out",
    "nexa-focus-ring":
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
  },
  // Ensure icon classes referenced dynamically are always generated.
  safelist: [
    "i-mdi-loading",
    "i-mdi-check",
    "i-mdi-close",
    "i-mdi-alert",
    "i-mdi-information",
    "i-mdi-eye",
    "i-mdi-eye-off",
    "i-mdi-chevron-right",
    "i-mdi-dots-horizontal",
    "i-carbon-user",
  ],
});
