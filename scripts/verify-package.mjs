/**
 * 本地消费者验证：用真实打包产物验证安装、类型、运行时和公开边界。
 * 全程不发布 npm，只使用 `npm pack` 生成的本地 tgz。
 *
 * 运行：npm run test:package
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const work = path.join(root, ".package-test");
const consumer = path.join(work, "consumer");
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

let step = "";
function ok(msg) {
  console.log(`  ✓ ${msg}`);
}
function fail(msg) {
  console.error(`\n[verify-package] 失败于步骤: ${step}\n${msg}`);
  console.error(`现场保留在 ${work} 供排查。`);
  process.exit(1);
}
function run(command, args, cwd) {
  const cmd = [command, ...args.map((a) => `"${a}"`)].join(" ");
  return execSync(cmd, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], shell: true });
}

// 版本与根 package-lock.json 保持一致，保证可复现
const CONSUMER_DEPS = {
  vue: "3.4.38",
};
const CONSUMER_DEV_DEPS = {
  "@vitejs/plugin-vue": "5.2.4",
  typescript: "5.3.3",
  vite: "5.4.21",
  "vue-tsc": "1.8.27",
};

fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(consumer, { recursive: true });

// ---------- 1. 构建并打包 ----------
step = "构建组件库 (npm run build)";
console.log("\n[1/6] 构建组件库");
run(npmCmd, ["run", "build"], root);

step = "npm pack";
console.log("\n[2/6] npm pack 并检查发布物边界");
const packOut = run(npmCmd, ["pack", "--pack-destination", work], root);
const tgzName = packOut.trim().split(/\r?\n/).pop().trim();
const tgzPath = path.join(work, tgzName);
if (!fs.existsSync(tgzPath)) fail(`未找到打包产物 ${tgzPath}`);
ok(`生成 ${tgzName}`);

// ---------- 2. 发布物边界检查 ----------
step = "检查 tarball 内容";
const dryRun = JSON.parse(run(npmCmd, ["pack", "--dry-run", "--json"], root));
const packedFiles = dryRun[0].files.map((f) => f.path.replace(/\\/g, "/"));

const required = [
  "package.json",
  "dist/index.d.ts",
  "dist/nexa-ui.es.js",
  "dist/nexa-ui.umd.js",
  "dist/style.css",
  "dist/types/index.d.ts",
];
for (const f of required) {
  if (!packedFiles.includes(f)) fail(`发布物缺少 ${f}\n实际内容:\n${packedFiles.join("\n")}`);
}
ok(`必需文件齐全（共 ${packedFiles.length} 个文件）`);

const forbidden = [/^(src|docs|scripts|public)\//, /App\.vue$/, /(^|\/)main\.ts$/, /index\.html$/, /\.config\.ts$/, /vite\.svg$/, /\.test\.ts$/];
for (const f of packedFiles) {
  for (const rule of forbidden) {
    if (rule.test(f)) fail(`发布物中不应包含 ${f}（命中规则 ${rule}）`);
  }
}
ok("无 src/、docs/、演示页、配置文件等私有内容");

// 样式入口内容断言：dist/style.css 必须同时包含设计变量、UnoCSS 工具类与图标，
// 否则文档约定的 `import "nexa-ui/style.css"` 无法还原组件外观
step = "样式入口内容检查";
const styleCss = fs.readFileSync(path.join(root, "dist", "style.css"), "utf8");
const styleExpectations = [
  ["--nexa-primary-500", "设计变量（variables.css）"],
  [".nexa-transition", "UnoCSS 快捷类"],
  [".bg-primary-600", "UnoCSS 工具类"],
  [".i-mdi-check", "Iconify 图标"],
];
for (const [needle, label] of styleExpectations) {
  if (!styleCss.includes(needle)) fail(`dist/style.css 缺少${label}（${needle}），样式入口不完整`);
}
ok("样式入口完整（设计变量 + 工具类 + 快捷类 + 图标）");

// ---------- 3. 搭建消费者项目并安装产物 ----------
step = "安装消费者依赖";
console.log("\n[3/6] 搭建消费者项目并安装 tgz");
fs.writeFileSync(
  path.join(consumer, "package.json"),
  JSON.stringify(
    {
      name: "nexa-ui-consumer-test",
      private: true,
      version: "0.0.0",
      type: "module",
      dependencies: { "nexa-ui": `file:../${tgzName}`, ...CONSUMER_DEPS },
      devDependencies: CONSUMER_DEV_DEPS,
    },
    null,
    2,
  ),
);
run(npmCmd, ["install", "--no-audit", "--no-fund", "--loglevel=error"], consumer);
ok("nexa-ui 已作为正式依赖安装（file: tgz）");

// ---------- 4. 入口解析边界 ----------
step = "入口解析边界检查";
console.log("\n[4/6] 检查模块解析边界");
const req = createRequire(path.join(consumer, "package.json"));

const resolvedMain = req.resolve("nexa-ui").replace(/\\/g, "/");
if (!resolvedMain.endsWith("dist/nexa-ui.umd.js")) fail(`require('nexa-ui') 解析异常: ${resolvedMain}`);
ok("require('nexa-ui') → dist/nexa-ui.umd.js");

const resolvedCss = req.resolve("nexa-ui/style.css").replace(/\\/g, "/");
if (!resolvedCss.endsWith("dist/style.css")) fail(`require('nexa-ui/style.css') 解析异常: ${resolvedCss}`);
ok("require('nexa-ui/style.css') → dist/style.css");

for (const privatePath of ["nexa-ui/src/index.ts", "nexa-ui/src/components/Button/NButton.vue", "nexa-ui/dist/index.d.ts"]) {
  let blocked = false;
  try {
    req.resolve(privatePath);
  } catch {
    blocked = true;
  }
  if (!blocked) fail(`私有路径 ${privatePath} 仍可被解析，exports 边界未生效`);
}
ok("私有路径（src、dist 内部文件）均被 exports 边界拦截");

// ---------- 5. 类型检查（含负向用例） ----------
step = "消费者类型检查";
console.log("\n[5/6] 类型检查（vue-tsc）");
const srcDir = path.join(consumer, "src");
fs.mkdirSync(srcDir, { recursive: true });

fs.writeFileSync(
  path.join(consumer, "tsconfig.json"),
  JSON.stringify(
    {
      compilerOptions: {
        target: "ESNext",
        module: "ESNext",
        moduleResolution: "bundler",
        lib: ["ESNext", "DOM", "DOM.Iterable"],
        strict: true,
        noEmit: true,
        jsx: "preserve",
        skipLibCheck: true,
        types: ["vite/client"],
      },
      include: ["src/**/*.ts", "src/**/*.vue"],
    },
    null,
    2,
  ),
);

fs.writeFileSync(
  path.join(srcDir, "main.ts"),
  `import { createApp } from "vue";
import NexaUI, { NButton, NInput, NTable } from "nexa-ui";
import type { Size, Variant, Status, Position, Column } from "nexa-ui";
import "nexa-ui/style.css";
import App from "./App.vue";

const app = createApp(App);
app.use(NexaUI);

// 公开类型可从正式入口导入
const size: Size = "md";
const variant: Variant = "solid";
const status: Status = "success";
const position: Position = "top-right";
const columns: Column[] = [{ key: "name", label: "姓名", sortable: true }];
void [size, variant, status, position, columns, NButton, NInput, NTable];

app.mount("#app");
`,
);

fs.writeFileSync(
  path.join(srcDir, "App.vue"),
  `<script setup lang="ts">
import { ref } from "vue";
import { NButton, NInput } from "nexa-ui";

const value = ref("");
function handleClick() {
  value.value = "clicked";
}
</script>

<template>
  <NButton variant="solid" size="md" @click="handleClick">确定</NButton>
  <NInput v-model="value" placeholder="请输入" />
</template>
`,
);

const bin = (name) => path.join(consumer, "node_modules", ".bin", process.platform === "win32" ? `${name}.cmd` : name);
run(bin("vue-tsc"), ["--noEmit"], consumer);
ok("正式入口的类型导入、插件 install、SFC 用法均通过 vue-tsc");

// 负向用例：从私有路径导入类型必须失败
step = "私有路径类型负向检查";
fs.writeFileSync(
  path.join(srcDir, "private-import.ts"),
  `import NButton from "nexa-ui/src/components/Button/NButton.vue";
void NButton;
`,
);
let leaked = true;
try {
  run(bin("vue-tsc"), ["--noEmit"], consumer);
} catch {
  leaked = false;
}
fs.rmSync(path.join(srcDir, "private-import.ts"));
if (leaked) fail("nexa-ui/src/... 私有路径在类型层面仍可导入");
ok("私有路径的类型导入被正确拒绝");

// ---------- 6. 运行时 + 产物构建 ----------
step = "运行时渲染检查";
console.log("\n[6/6] 运行时渲染（SSR）与 Vite 构建");
fs.writeFileSync(
  path.join(srcDir, "ssr-check.mjs"),
  `import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import NexaUI, { NButton } from "nexa-ui";

if (typeof NexaUI?.install !== "function") {
  throw new Error("默认导出不是合法的 Vue 插件（缺少 install）");
}
const app = createSSRApp({
  render: () => h(NButton, { variant: "outline", size: "lg" }, () => "Hello Nexa"),
});
app.use(NexaUI);
const html = await renderToString(app);
if (!html.includes("Hello Nexa") || !html.includes("<button")) {
  throw new Error("NButton SSR 渲染结果异常: " + html);
}
console.log("SSR html:", html.slice(0, 120));
`,
);
execSync(`node "${path.join(srcDir, "ssr-check.mjs")}"`, { cwd: consumer, stdio: "inherit" });
ok("ES 产物在 Node 下可加载，插件安装 + NButton 渲染成立");

fs.writeFileSync(
  path.join(consumer, "index.html"),
  `<!doctype html>
<html lang="zh-CN">
  <head><meta charset="UTF-8" /><title>consumer</title></head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
);
fs.writeFileSync(
  path.join(consumer, "vite.config.ts"),
  `import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  build: { outDir: "dist", copyPublicDir: false },
});
`,
);
run(bin("vite"), ["build"], consumer);
const assets = fs.readdirSync(path.join(consumer, "dist", "assets"));
if (!assets.some((f) => f.endsWith(".css"))) fail("消费者构建产物中未找到样式（nexa-ui/style.css 未生效）");
ok("消费者 Vite 构建通过，样式随产物输出");

fs.rmSync(work, { recursive: true, force: true });
console.log("\n[verify-package] 全部通过：安装、类型、运行时、构建、边界检查均成立。\n");
