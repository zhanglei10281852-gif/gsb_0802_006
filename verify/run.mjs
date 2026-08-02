// Fully local consumer verification for the published Nexa UI package.
//
// It does NOT publish to npm. Instead it:
//   1. builds the library and `npm pack`s the real tarball,
//   2. installs that tarball into a throwaway consumer project,
//   3. type-checks the consumer (formal entry + types must work; a deep
//      `nexa-ui/src/...` import must be rejected),
//   4. runs the consumer at runtime (plugin install + component render),
//   5. asserts the tarball contains only the intended public artifacts.
//
// Versions are pinned to the root package.json so a clean run reproduces the
// same result the first round established.
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  rmSync,
  cpSync,
  writeFileSync,
  readFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(import.meta.url), "..", "..");
const fixture = join(root, "verify", "fixture");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(cmd, args, cwd) {
  return execFileSync(cmd, args, {
    cwd,
    stdio: "pipe",
    encoding: "utf8",
    shell: process.platform === "win32",
  });
}

function pinnedVersions() {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  return {
    vue: pkg.devDependencies.vue,
    typescript: pkg.devDependencies.typescript,
    "vue-tsc": pkg.devDependencies["vue-tsc"],
  };
}

function step(msg) {
  console.log(`\n▶ ${msg}`);
}

const consumer = mkdtempSync(join(tmpdir(), "nexa-consumer-"));
let tarball;
try {
  step("Building library");
  run(npm, ["run", "build"], root);

  step("Packing tarball (npm pack)");
  const packed = run(npm, ["pack", "--silent"], root).trim().split(/\r?\n/).pop();
  tarball = join(root, packed);
  if (!existsSync(tarball)) throw new Error(`pack did not produce ${packed}`);

  step("Asserting tarball only ships public artifacts");
  const listing = run(npm, ["pack", "--dry-run", "--json"], root);
  const files = JSON.parse(listing)[0].files.map((f) => f.path).sort();
  const allowed = new Set([
    "package.json",
    "README.md",
    "dist/index.d.ts",
    "dist/nexa-ui.css",
    "dist/nexa-ui.js",
    "dist/nexa-ui.umd.cjs",
  ]);
  const leaks = files.filter((f) => !allowed.has(f));
  if (leaks.length) {
    throw new Error(`Unexpected files in package: ${leaks.join(", ")}`);
  }
  const forbidden = files.filter(
    (f) => f.startsWith("src/") || f.startsWith("docs/") || f === "index.html",
  );
  if (forbidden.length) {
    throw new Error(`Private/preview files leaked: ${forbidden.join(", ")}`);
  }
  console.log(`  package files: ${files.join(", ")}`);

  step("Setting up throwaway consumer project");
  cpSync(fixture, consumer, { recursive: true });
  const pins = pinnedVersions();
  writeFileSync(
    join(consumer, "package.json"),
    JSON.stringify(
      {
        name: "nexa-ui-consumer",
        private: true,
        type: "module",
        dependencies: {
          "nexa-ui": `file:${tarball.replace(/\\/g, "/")}`,
          vue: pins.vue,
        },
        devDependencies: {
          typescript: pins.typescript,
          "vue-tsc": pins["vue-tsc"],
        },
      },
      null,
      2,
    ),
  );

  step("Installing packed tarball into consumer");
  run(npm, ["install", "--no-audit", "--no-fund"], consumer);

  step("Type-checking consumer (entry types + blocked deep import)");
  console.log(run(npm, ["exec", "--", "vue-tsc", "--noEmit", "-p", "tsconfig.json"], consumer) || "  (no output)");

  step("Running consumer at runtime (plugin install + render)");
  console.log(run("node", ["runtime.mjs"], consumer).trim());

  console.log("\n✅ Consumer verification passed.");
} catch (err) {
  console.error("\n❌ Consumer verification FAILED\n");
  if (err.stdout) console.error(String(err.stdout));
  if (err.stderr) console.error(String(err.stderr));
  if (!err.stdout && !err.stderr) console.error(err.message);
  process.exitCode = 1;
} finally {
  rmSync(consumer, { recursive: true, force: true });
  if (tarball) rmSync(tarball, { force: true });
}
