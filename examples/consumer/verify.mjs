import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..", "..");
const pkgName = "nexa-ui";
const tgzName = `${pkgName}-0.1.0.tgz`;
const tgzPath = join(projectRoot, tgzName);

let failures = 0;
function check(condition, message) {
  if (condition) {
    console.log(`  \u2713 ${message}`);
  } else {
    console.error(`  \u2717 ${message}`);
    failures++;
  }
}

async function main() {
  console.log("\n[1/4] Tarball exists and is the packed build artifact");
  check(existsSync(tgzPath), `${tgzName} present at repo root`);

  console.log("\n[2/4] Package self-description (resolved from node_modules)");
  const require = createRequire(import.meta.url);
  const resolvedEntry = require.resolve(pkgName);
  const installedPkgPath = resolve(dirname(resolvedEntry), "..");
  const installedPkg = JSON.parse(
    readFileSync(join(installedPkgPath, "package.json"), "utf8"),
  );
  check(installedPkg.name === pkgName, `name is "${pkgName}"`);
  check(
    typeof installedPkg.exports?.["."]?.import === "string" &&
      installedPkg.exports["."].import.startsWith("./dist/"),
    "exports['.'].import points into dist/ (no src/ leakage)",
  );
  check(
    installedPkg.exports?.["./style.css"] === "./dist/style.css",
    "exports['./style.css'] is exposed",
  );
  check(
    installedPkg.files?.length === 1 && installedPkg.files[0] === "dist",
    "files allowlist is exactly [\"dist\"]",
  );

  console.log("\n[3/4] Public entry is usable from ESM");
  const mod = await import(pkgName);
  check(typeof mod.default?.install === "function", "default export has install() plugin");
  const expectedComponents = [
    "NButton",
    "NInput",
    "NCard",
    "NAvatar",
    "NTabs",
    "NBreadcrumb",
    "NToast",
    "NModal",
    "NSkeleton",
    "NTable",
    "NBadge",
  ];
  for (const name of expectedComponents) {
    check(mod[name] != null, `named export "${name}" is present`);
  }

  const stylePath = resolve(installedPkgPath, "dist", "style.css");
  check(existsSync(stylePath), "dist/style.css exists in installed package");
  const css = readFileSync(stylePath, "utf8");
  check(css.length > 0, "dist/style.css is non-empty");
  check(
    css.includes("--nexa-primary-500") && css.includes("--nexa-surface-900"),
    "dist/style.css contains Nexa design tokens",
  );
  check(
    css.includes(".bg-primary-600") || css.includes("bg-primary-600"),
    "dist/style.css contains UnoCSS atomic output",
  );

  const typeEntryPath = resolve(installedPkgPath, "dist", "index.d.ts");
  check(existsSync(typeEntryPath), "dist/index.d.ts type entry exists");
  const typeEntry = readFileSync(typeEntryPath, "utf8");
  for (const name of expectedComponents) {
    check(
      typeEntry.includes(name),
      `type entry declares "${name}"`,
    );
  }
  const publicTypesFile = readFileSync(
    resolve(installedPkgPath, "dist", "types", "index.d.ts"),
    "utf8",
  );
  for (const t of ["Size", "Variant", "Status", "Position"]) {
    check(
      publicTypesFile.includes(`export type ${t}`),
      `public type "${t}" is exported from the package`,
    );
  }

  console.log("\n[4/4] Private source paths are NOT reachable via the package");
  const blocked = [
    `${pkgName}/src/index.ts`,
    `${pkgName}/src/components/Button/NButton.vue`,
    `${pkgName}/src/components/Button`,
    `${pkgName}/src/App.vue`,
    `${pkgName}/dist/components/Button/index.js`,
  ];
  for (const spec of blocked) {
    let reachable = false;
    try {
      require.resolve(spec);
      reachable = true;
    } catch {
      reachable = false;
    }
    check(!reachable, `deep/private path rejected: ${spec}`);
  }

  const distDir = join(installedPkgPath, "dist");
  const walk = (dir) =>
    readdirSync(dir).flatMap((entry) => {
      const full = join(dir, entry);
      return statSync(full).isDirectory() ? walk(full) : [full];
    });
  const publishedFiles = walk(distDir).map((f) => f.slice(installedPkgPath.length + 1).replace(/\\/g, "/"));
  const forbidden = publishedFiles.filter(
    (f) =>
      f.endsWith(".test.d.ts") ||
      f.endsWith(".spec.d.ts") ||
      f.includes("App.vue") ||
      f.includes("main.") ||
      f.includes("counter.") ||
      f.includes("test-setup."),
  );
  check(forbidden.length === 0, `no test/demo artifacts in dist (found: ${forbidden.join(", ") || "none"})`);

  console.log("");
  if (failures > 0) {
    console.error(`Consumer verification FAILED with ${failures} issue(s).`);
    process.exit(1);
  }
  console.log("Consumer verification PASSED.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
