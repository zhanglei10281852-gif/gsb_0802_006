// Unified quality gate for Nexa UI — the SINGLE source of truth shared by CI and
// local contributors. There is intentionally no second, divergent checklist:
// both `.github/workflows/ci.yml` and a developer on Windows run exactly this.
//
// Why it exists: a dependency-cache incident let a change that never actually
// ran the docs build and consumer verification appear "green". This gate always
// starts from locked dependencies and then runs every stage in order, blocking
// on the first failure so nothing can be silently skipped.
//
// It uses NO publish credentials and NO external/hosted build service, and it
// must not leave build output in the source tree.
//
// Usage:
//   node scripts/gate.mjs            # full gate: reinstall from lockfile, then all stages
//   node scripts/gate.mjs --no-install  # skip the reinstall (faster local reruns)
//   npm run gate                     # same as the full gate
//
// Exit code is non-zero on the first failing stage; the failing stage name and
// the exact command to reproduce it locally are printed.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(import.meta.url), "..", "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const skipInstall = process.argv.includes("--no-install");

// Ordered stages. Each blocks the next. `install` reinstalls strictly from the
// lockfile so a stale/dirty node_modules cache cannot mask a real failure.
const stages = [
  {
    name: "install (locked deps)",
    cmd: npm,
    args: ["ci"],
    skip: skipInstall,
    why: "从 package-lock.json 严格还原依赖，杜绝缓存假绿",
  },
  { name: "typecheck", cmd: npm, args: ["run", "typecheck"], why: "类型检查" },
  { name: "test", cmd: npm, args: ["run", "test"], why: "组件测试（Vitest）" },
  { name: "build", cmd: npm, args: ["run", "build"], why: "组件库构建" },
  { name: "docs:build", cmd: npm, args: ["run", "docs:build"], why: "文档构建" },
  {
    name: "verify:pack",
    cmd: npm,
    args: ["run", "verify:pack"],
    why: "打包后本地消费者验证（安装 + 类型 + 运行 + 边界断言）",
  },
];

function runStage(stage) {
  const shown = `${stage.cmd} ${stage.args.join(" ")}`;
  console.log(`\n${"=".repeat(64)}\n▶ [gate] ${stage.name}  —  ${stage.why}\n  $ ${shown}\n${"=".repeat(64)}`);
  const res = spawnSync(stage.cmd, stage.args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (res.status !== 0) {
    console.error(
      `\n❌ [gate] FAILED at stage "${stage.name}" (exit ${res.status ?? "signal"}).\n` +
        `   本地在 Windows 复现该阶段：\n     ${shown}\n` +
        `   （或从头跑完整门禁：npm run gate）`,
    );
    process.exit(res.status || 1);
  }
}

// The gate must not leave build output in the source tree. Build artifacts
// (dist/, dist-preview/, docs/.vitepress/dist/, *.tgz) are gitignored, so if any
// show up in `git status` after the run, either a stage wrote into the wrong
// place or an ignore rule was dropped. We check ONLY these build-output paths so
// a contributor's legitimate in-progress source edits don't trip the gate.
// Requires git; skipped gracefully when git is unavailable.
function assertNoBuildOutputInTree() {
  const res = spawnSync("git", ["status", "--porcelain", "--ignored"], {
    cwd: root,
    encoding: "utf8",
  });
  if (res.status !== 0 || typeof res.stdout !== "string") {
    console.warn("\n⚠ [gate] 跳过构建产物检查（git 不可用）。");
    return;
  }
  // Match tracked/untracked (not ignored) build-output paths. Ignored ones are
  // expected and fine; a leak means the path is NOT ignored yet present.
  const buildOutput = /(^|\/)(dist|dist-preview)\//;
  const docsDist = /docs\/\.vitepress\/dist\//;
  const tarball = /\.tgz$/;
  const leaks = res.stdout
    .split(/\r?\n/)
    .filter(Boolean)
    .filter((line) => {
      const status = line.slice(0, 2);
      const path = line.slice(3);
      // "!!" = ignored (expected); anything else that matches a build path leaked.
      if (status === "!!") return false;
      return buildOutput.test(path) || docsDist.test(path) || tarball.test(path);
    });
  if (leaks.length) {
    console.error(
      "\n❌ [gate] 检测到构建产物混入源码（未被忽略且已出现在工作树）：\n" +
        leaks.map((l) => `   ${l}`).join("\n") +
        "\n   dist/、dist-preview/、docs/.vitepress/dist/、*.tgz 必须保持在 .gitignore 内、不进入源码。",
    );
    process.exit(1);
  }
  console.log("\n✔ [gate] 无构建产物混入源码（dist/、docs 产物、*.tgz 均未泄漏）。");
}

console.log("Nexa UI 质量门禁 — CI 与本地共用的唯一检查入口");
if (!existsSync(resolve(root, "package-lock.json"))) {
  console.error("❌ [gate] 缺少 package-lock.json，无法从锁定依赖开始。");
  process.exit(1);
}
if (skipInstall) {
  console.log("(--no-install: 跳过依赖重装，仅用于本地快速复跑)");
}

for (const stage of stages) {
  if (stage.skip) {
    console.log(`\n▷ [gate] 跳过 ${stage.name}（--no-install）`);
    continue;
  }
  runStage(stage);
}

assertNoBuildOutputInTree();

console.log("\n✅ [gate] 全部阶段通过：类型 · 测试 · 组件构建 · 文档构建 · 打包后消费。");
