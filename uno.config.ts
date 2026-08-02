import {
  defineConfig,
  presetUno,
  presetAttributify,
  presetIcons,
  transformerDirectives,
  transformerVariantGroup,
} from "unocss";

export default defineConfig({
  presets: [
    presetUno(),
    presetAttributify(),
    presetIcons({
      scale: 1.2,
      warn: false,
      collections: {
        mdi: () =>
          import("@iconify-json/mdi/icons.json").then((i) => i.default),
        carbon: () =>
          import("@iconify-json/carbon/icons.json").then((i) => i.default),
      },
    }),
  ],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  theme: {
    colors: {
      primary: {
        50: "var(--nexa-primary-50)",
        100: "var(--nexa-primary-100)",
        200: "var(--nexa-primary-200)",
        300: "var(--nexa-primary-300)",
        400: "var(--nexa-primary-400)",
        500: "var(--nexa-primary-500)",
        600: "var(--nexa-primary-600)",
        700: "var(--nexa-primary-700)",
        800: "var(--nexa-primary-800)",
        900: "var(--nexa-primary-900)",
      },
      surface: {
        0: "var(--nexa-surface-0)",
        50: "var(--nexa-surface-50)",
        100: "var(--nexa-surface-100)",
        200: "var(--nexa-surface-200)",
        300: "var(--nexa-surface-300)",
        400: "var(--nexa-surface-400)",
        500: "var(--nexa-surface-500)",
        600: "var(--nexa-surface-600)",
        700: "var(--nexa-surface-700)",
        800: "var(--nexa-surface-800)",
        900: "var(--nexa-surface-900)",
      },
      success: {
        100: "#dcfce7",
        500: "var(--nexa-success-500)",
        600: "var(--nexa-success-600)",
        700: "#15803d",
      },
      warning: {
        100: "#fef3c7",
        500: "var(--nexa-warning-500)",
        600: "var(--nexa-warning-600)",
      },
      error: {
        100: "#fee2e2",
        500: "var(--nexa-error-500)",
        600: "var(--nexa-error-600)",
      },
      info: {
        100: "#dbeafe",
        500: "var(--nexa-info-500)",
        600: "var(--nexa-info-600)",
      },
    },
    zIndex: {
      dropdown: "1000",
      modal: "1100",
      toast: "1200",
    },
  },
  shortcuts: {
    "nexa-transition": "transition-all duration-200 ease-in-out",
    "nexa-focus-ring":
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 focus-visible:ring-offset-2",
  },
  safelist: [
    "i-carbon-user",
    "i-mdi-loading",
    "i-mdi-close",
    "i-mdi-check",
    "i-mdi-alert",
    "i-mdi-information",
    "i-mdi-eye",
    "i-mdi-eye-off",
    "i-mdi-chevron-right",
    "i-mdi-chevron-left",
    "i-mdi-dots-horizontal",
    "i-mdi-menu-down",
  ],
});
