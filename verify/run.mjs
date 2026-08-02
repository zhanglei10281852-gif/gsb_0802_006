// Fully local consumer verification for the published Nexa UI package.
//
// It does NOT publish to npm. Instead it:
//   1. builds the library and `npm pack`s the real tarball,
//   2. asserts the tarball contains only the intended public artifacts,
//   3. cross-checks the PUBLIC CAPABILITY SURFACE across the four points a
//      release owner observes — built type declarations, style entry, docs, and
//      the installed consumer — against verify/public-api.json (the single
//      source of truth); any drift fails here, identically local and in the gate,
//   4. installs that tarball into a throwaway consumer project,
//   5. type-checks the consumer (formal entry + full type surface; a deep
//      `nexa-ui/src/...` import must be rejected),
//   6. runs the consumer at runtime (plugin install + render of all components).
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
const manifest = JSON.parse(
  readFileSync(join(root, "verify", "public-api.json"), "utf8").replace(
    /^\uFEFF/,
    "",
  ),
);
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
    "@vueuse/motion": pkg.dependencies["@vueuse/motion"],
  };
}

function step(msg) {
  console.log(`\n▶ ${msg}`);
}

// Cross-check the public capability surface across the four points a release
// owner observes, all against verify/public-api.json:
//   (1) built type declarations  dist/index.d.ts
//   (2) style entry              dist/nexa-ui.css  (nexa-ui/style.css export)
//   (3) docs                     a page + sidebar link per component
//   (4) consumer fixture         imports/renders every component + uses every type
// A mismatch anywhere throws, so drift fails identically in local runs and CI.
function crossCheckPublicSurface() {
  const { components, types, componentDocPages } = manifest;
  const problems = [];

  // (1) Built type declarations must export every component and type.
  const dts = readFileSync(join(root, "dist", "index.d.ts"), "utf8");
  for (const name of components) {
    const re = new RegExp(`export declare const ${name}\\b`);
    if (!re.test(dts)) problems.push(`dist/index.d.ts missing component export: ${name}`);
  }
  for (const t of types) {
    const re = new RegExp(`export declare (type|interface) ${t}\\b`);
    if (!re.test(dts)) problems.push(`dist/index.d.ts missing type export: ${t}`);
  }

  // (2) Style entry (nexa-ui/style.css -> dist/nexa-ui.css) exists and is real.
  const cssPath = join(root, "dist", "nexa-ui.css");
  if (!existsSync(cssPath) || readFileSync(cssPath, "utf8").trim().length === 0) {
    problems.push("style entry dist/nexa-ui.css is missing or empty");
  }

  // (3) Docs: every component has a markdown page AND a sidebar link.
  const sidebar = readFileSync(
    join(root, "docs", ".vitepress", "config.ts"),
    "utf8",
  );
  for (const name of components) {
    const slug = componentDocPages[name];
    if (!slug) {
      problems.push(`manifest has no doc page mapping for ${name}`);
      continue;
    }
    if (!existsSync(join(root, "docs", "components", `${slug}.md`))) {
      problems.push(`docs page missing for ${name}: docs/components/${slug}.md`);
    }
    if (!sidebar.includes(`/components/${slug}`)) {
      problems.push(`docs sidebar link missing for ${name}: /components/${slug}`);
    }
  }

  // (4) Consumer fixture must observe every component and every type, so the
  //     runtime/type check below actually covers the whole advertised surface.
  const smoke = readFileSync(join(fixture, "src", "smoke.ts"), "utf8");
  const runtime = readFileSync(join(fixture, "runtime.mjs"), "utf8");
  for (const name of components) {
    if (!smoke.includes(name)) problems.push(`consumer type fixture omits component: ${name}`);
    if (!runtime.includes(name)) problems.push(`consumer runtime fixture omits component: ${name}`);
  }
  for (const t of types) {
    if (!smoke.includes(t)) problems.push(`consumer type fixture omits type: ${t}`);
  }

  if (problems.length) {
    throw new Error(
      "Public surface drift detected (docs / artifact / style / consumer disagree):\n" +
        problems.map((p) => `  - ${p}`).join("\n"),
    );
  }
  console.log(
    `  ${components.length} components + ${types.length} types agree across ` +
      "types(dist), style entry, docs, and consumer.",
  );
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

  step("Cross-checking public surface across the four observers");
  crossCheckPublicSurface();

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
          "@vueuse/motion": pins["@vueuse/motion"],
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
