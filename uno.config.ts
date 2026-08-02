import { defineConfig, presetWind, presetIcons } from "unocss";

function loadCollection(name: string) {
  return async () => {
    const mod = await import(`@iconify-json/${name}/icons.json`);
    return mod.default;
  };
}

export default defineConfig({
  presets: [
    presetWind(),
    presetIcons({
      scale: 1.2,
      warn: true,
      collections: {
        mdi: loadCollection("mdi"),
        carbon: loadCollection("carbon"),
      },
    }),
  ],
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
        100: "var(--nexa-success-100)",
        500: "var(--nexa-success-500)",
        600: "var(--nexa-success-600)",
        700: "var(--nexa-success-700)",
      },
      warning: {
        100: "var(--nexa-warning-100)",
        500: "var(--nexa-warning-500)",
        600: "var(--nexa-warning-600)",
      },
      error: {
        100: "var(--nexa-error-100)",
        500: "var(--nexa-error-500)",
        600: "var(--nexa-error-600)",
      },
      info: {
        100: "var(--nexa-info-100)",
        500: "var(--nexa-info-500)",
        600: "var(--nexa-info-600)",
      },
    },
    zIndex: {
      dropdown: "var(--nexa-z-dropdown)",
      modal: "var(--nexa-z-modal)",
      toast: "var(--nexa-z-toast)",
    },
    fontFamily: {
      sans: "var(--nexa-font-sans)",
      mono: "var(--nexa-font-mono)",
    },
  },
  shortcuts: {
    "nexa-transition": "transition-all duration-200 ease-in-out",
    "nexa-focus-ring":
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
  },
  content: {
    pipeline: {
      include: [
        /\.(vue|svelte|[jt]sx?|mdx?|astro|elm|php|phtml|html)($|\?)/,
        "src/**/*.{vue,ts,js}",
        "docs/**/*.{vue,ts,js,md}",
      ],
    },
  },
});
