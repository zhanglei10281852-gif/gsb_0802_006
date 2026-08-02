import { execSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

const PASS = "  \x1b[32m✓\x1b[0m";
const FAIL = "  \x1b[31m✗\x1b[0m";
const INFO = "  \x1b[36m→\x1b[0m";
const BOLD = "\x1b[1m";
const RESET = "\x1b[0m";

const results = [];

function check(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log(`${PASS} ${name}`);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.log(`${FAIL} ${name}`);
    console.log(`    ${err.message.split("\n").join("\n    ")}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function run(cmd, opts = {}) {
  return execSync(cmd, {
    cwd: ROOT,
    encoding: "utf-8",
    stdio: opts.silent ? "pipe" : "inherit",
    ...opts,
  });
}

console.log(`\n${BOLD}Nexa UI — 本地消费者验证${RESET}\n`);

const skipBuild = process.argv.includes("--skip-build");

// ── Step 1: Build (or verify dist exists) ──────────────────────────
if (skipBuild) {
  console.log(`${INFO} 1/6  跳过构建（--skip-build），检查 dist/ 是否存在...`);
  assert(
    existsSync(join(ROOT, "dist", "nexa-ui.js")) &&
      existsSync(join(ROOT, "dist", "nexa-ui.cjs")) &&
      existsSync(join(ROOT, "dist", "style.css")) &&
      existsSync(join(ROOT, "dist", "index.d.ts")),
    "dist/ 不完整，请先运行 npm run build",
  );
  console.log(`${PASS} dist/ 产物完整`);
} else {
  console.log(`${INFO} 1/6  构建组件库...`);
  run("npm run build", { stdio: "pipe" });
}

// ── Step 2: Pack ───────────────────────────────────────────────────
console.log(`${INFO} 2/6  打包 tarball (npm pack)...`);
const packOutput = run("npm pack", { silent: true }).trim();
const tarball = packOutput.split("\n").pop().trim();
const tarballPath = resolve(ROOT, tarball);
assert(existsSync(tarballPath), `tarball not found: ${tarball}`);
console.log(`${PASS} 已生成 ${tarball}`);

// ── Step 3: Create consumer project ────────────────────────────────
console.log(`${INFO} 3/6  创建临时消费者项目...`);
const consumerDir = mkdtempSync(join(tmpdir(), "nexa-consumer-"));

const consumerPkg = {
  name: "nexa-consumer-test",
  version: "0.0.0",
  private: true,
  type: "module",
};
writeFileSync(join(consumerDir, "package.json"), JSON.stringify(consumerPkg, null, 2));

const consumerTsconfig = {
  compilerOptions: {
    target: "ES2020",
    module: "ESNext",
    moduleResolution: "bundler",
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    esModuleInterop: true,
    lib: ["ES2020", "DOM", "DOM.Iterable"],
  },
  include: ["src/**/*.ts"],
};
writeFileSync(join(consumerDir, "tsconfig.json"), JSON.stringify(consumerTsconfig, null, 2));

mkdirSync(join(consumerDir, "src"), { recursive: true });

// Consumer entry: exercises every public import path and type
const consumerEntry = `
import type { App } from "vue";
import NexaUI, {
  NButton,
  NInput,
  NCard,
  NAvatar,
  NTabs,
  NBreadcrumb,
  NToast,
  NModal,
  NSkeleton,
  NTable,
  NBadge,
} from "nexa-ui";
import type {
  Size,
  Variant,
  Status,
  Position,
  Column,
} from "nexa-ui";
import "nexa-ui/style.css";

// Plugin install shape: default export must be a Vue plugin
const plugin: { install: (app: App) => void } = NexaUI;
void plugin;

// All named exports must be defined component objects
const components = {
  NButton, NInput, NCard, NAvatar, NTabs,
  NBreadcrumb, NToast, NModal, NSkeleton, NTable, NBadge,
};
for (const [name, comp] of Object.entries(components)) {
  if (!comp || typeof comp !== "object") {
    throw new Error(\`Expected \${name} to be a component object\`);
  }
}

// Type-only smoke checks
const size: Size = "md";
const variant: Variant = "solid";
const status: Status = "success";
const position: Position = "top-right";
type Row = { id: number; name: string };
const column: Column<Row> = { key: "name", label: "Name" };

void size; void variant; void status; void position; void column;
export default components;
`;
writeFileSync(join(consumerDir, "src", "index.ts"), consumerEntry);

// ── Step 4: Install ────────────────────────────────────────────────
console.log(`${INFO} 4/6  安装 tarball 与 peer dependencies...`);
const installCmd =
  `npm install "${tarballPath}" vue@~3.4.0 @vueuse/motion@^2.2.0 typescript@5.3.3 --no-audit --no-fund --loglevel=error`;
run(installCmd, { cwd: consumerDir, stdio: "pipe" });

assert(
  existsSync(join(consumerDir, "node_modules", "nexa-ui", "package.json")),
  "nexa-ui not found in consumer node_modules",
);
assert(
  existsSync(join(consumerDir, "node_modules", "nexa-ui", "dist", "nexa-ui.js")),
  "nexa-ui ESM bundle missing",
);
assert(
  existsSync(join(consumerDir, "node_modules", "nexa-ui", "dist", "style.css")),
  "nexa-ui style.css missing",
);
assert(
  existsSync(join(consumerDir, "node_modules", "nexa-ui", "dist", "index.d.ts")),
  "nexa-ui type declarations missing",
);
console.log(`${PASS} 包已安装，dist 产物可访问`);

// ── Step 5: Type checking ──────────────────────────────────────────
console.log(`${INFO} 5/6  TypeScript 类型检查...`);
try {
  execSync("npx tsc --noEmit", {
    cwd: consumerDir,
    encoding: "utf-8",
    stdio: "pipe",
  });
  results.push({ name: "TypeScript 类型检查通过", ok: true });
  console.log(`${PASS} TypeScript 类型检查通过`);
} catch (err) {
  results.push({
    name: "TypeScript 类型检查通过",
    ok: false,
    error: err.stdout || err.stderr || err.message,
  });
  console.log(`${FAIL} TypeScript 类型检查失败`);
  console.log(`    ${String(err.stdout || err.stderr || "").trim()}`);
}

// ── Step 6: Runtime + boundary checks ──────────────────────────────
console.log(`${INFO} 6/6  运行时导入与边界检查...`);

check("默认导出是带 install 方法的插件对象", () => {
  const pkgPath = join(consumerDir, "node_modules", "nexa-ui", "dist", "nexa-ui.js");
  const code = readFileSync(pkgPath, "utf-8");
  assert(/install\s*[:(]/.test(code), "bundle does not contain install method");
});

check("CSS 产物包含设计令牌", () => {
  const css = readFileSync(
    join(consumerDir, "node_modules", "nexa-ui", "dist", "style.css"),
    "utf-8",
  );
  assert(css.includes("--nexa-primary-500"), "missing --nexa-primary-500");
  assert(css.includes("--nexa-surface-900"), "missing --nexa-surface-900");
});

check("CSS 产物包含 UnoCSS 工具类", () => {
  const css = readFileSync(
    join(consumerDir, "node_modules", "nexa-ui", "dist", "style.css"),
    "utf-8",
  );
  assert(css.includes(".bg-primary-600"), "missing .bg-primary-600 utility");
  assert(css.includes(".rounded-lg"), "missing .rounded-lg utility");
});

check("CSS 产物包含图标（内联 SVG mask）", () => {
  const css = readFileSync(
    join(consumerDir, "node_modules", "nexa-ui", "dist", "style.css"),
    "utf-8",
  );
  assert(css.includes(".i-mdi-loading"), "missing .i-mdi-loading icon");
  assert(css.includes(".i-mdi-close"), "missing .i-mdi-close icon");
});

check("发布物不含 src 私有路径", () => {
  const pkgDir = join(consumerDir, "node_modules", "nexa-ui");
  assert(!existsSync(join(pkgDir, "src")), "src/ directory leaked into package");
  assert(!existsSync(join(pkgDir, "docs")), "docs/ directory leaked into package");
  assert(!existsSync(join(pkgDir, "App.vue")), "App.vue leaked into package");
});

check("深路径导入 nexa-ui/src/* 被 exports 阻断", () => {
  const resolved = join(
    consumerDir,
    "node_modules",
    "nexa-ui",
    "src",
    "components",
    "Button",
  );
  assert(!existsSync(resolved), "deep import path exists — exports boundary is broken");
});

check("类型声明导出全部 11 个组件", () => {
  const dts = readFileSync(
    join(consumerDir, "node_modules", "nexa-ui", "dist", "index.d.ts"),
    "utf-8",
  );
  const names = [
    "NButton", "NInput", "NCard", "NAvatar", "NTabs",
    "NBreadcrumb", "NToast", "NModal", "NSkeleton", "NTable", "NBadge",
  ];
  for (const name of names) {
    assert(
      new RegExp(`export declare const ${name}[^a-zA-Z]`).test(dts),
      `missing type export: ${name}`,
    );
  }
});

check("类型声明导出公共类型 Size/Variant/Status/Position/Column", () => {
  const dts = readFileSync(
    join(consumerDir, "node_modules", "nexa-ui", "dist", "index.d.ts"),
    "utf-8",
  );
  for (const t of ["Size", "Variant", "Status", "Position", "Column"]) {
    assert(
      new RegExp(`export declare (type|interface) ${t}[^a-zA-Z]`).test(dts),
      `missing type: ${t}`,
    );
  }
});

check("package.json exports 仅暴露 . 和 ./style.css", () => {
  const pkgJson = JSON.parse(
    readFileSync(join(consumerDir, "node_modules", "nexa-ui", "package.json"), "utf-8"),
  );
  const exportKeys = Object.keys(pkgJson.exports);
  assert(exportKeys.length === 3, `expected 3 export keys, got ${exportKeys.length}: ${exportKeys.join(", ")}`);
  assert("." in pkgJson.exports, "missing '.' export");
  assert("./style.css" in pkgJson.exports, "missing './style.css' export");
  assert("./package.json" in pkgJson.exports, "missing './package.json' export");
});

// ── Cleanup ────────────────────────────────────────────────────────
rmSync(consumerDir, { recursive: true, force: true });
rmSync(tarballPath, { force: true });

// ── Report ─────────────────────────────────────────────────────────
const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok).length;
const total = results.length;

console.log(`\n${BOLD}结果: ${passed}/${total} 通过${RESET}`);
if (failed > 0) {
  console.log(`\n${FAIL} ${failed} 项失败:\n`);
  for (const r of results.filter((r) => !r.ok)) {
    console.log(`  - ${r.name}`);
    if (r.error) console.log(`    ${r.error.split("\n").slice(0, 5).join("\n    ")}`);
  }
  process.exit(1);
} else {
  console.log(`${PASS} 消费者验证全部通过 — 包可安装、类型可解析、产物可使用。\n`);
}
