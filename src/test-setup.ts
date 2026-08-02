import { config } from "@vue/test-utils";
import { MotionPlugin } from "@vueuse/motion";
import "@testing-library/jest-dom/vitest";

config.global.plugins = [MotionPlugin];
