import { config } from "@vue/test-utils";
import { MotionPlugin } from "@vueuse/motion";

// NModal / NToast use the `v-motion` directive from @vueuse/motion. Register the
// plugin globally for all rendered components so tests exercise the real markup
// without "Failed to resolve directive: motion" warnings.
config.global.plugins = [MotionPlugin];
