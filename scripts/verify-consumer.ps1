# Local consumer verification for nexa-ui.
# Runs entirely offline against the built tarball: build:lib -> npm pack ->
# install into examples/consumer -> typecheck -> build -> boundary checks.
# No npm publish, no network once dependencies are installed.
#
# Parameters:
#   -SkipBuild   Reuse an already-built dist/ and existing tarball. Used by the
#                quality gate so "component build" stays a separate blocking
#                stage instead of being rebuilt here.

param(
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$tgz = Join-Path $repoRoot "nexa-ui-0.1.0.tgz"
$consumer = Join-Path $repoRoot "examples\consumer"

if (-not $SkipBuild) {
  Write-Host "==> Building component library (npm run build:lib)" -ForegroundColor Cyan
  npm run build:lib
  if ($LASTEXITCODE -ne 0) { throw "build:lib failed" }

  Write-Host "==> Packing tarball (npm pack --ignore-scripts)" -ForegroundColor Cyan
  if (Test-Path $tgz) { Remove-Item $tgz -Force }
  npm pack --ignore-scripts
  if ($LASTEXITCODE -ne 0) { throw "npm pack failed" }
  if (-not (Test-Path $tgz)) { throw "tarball not produced: $tgz" }
  Write-Host "    produced: $tgz"
} else {
  if (-not (Test-Path $tgz)) { throw "SkipBuild was set but tarball not found: $tgz (run npm run build:lib / npm run pack:local first)" }
  Write-Host "==> Reusing existing tarball: $tgz" -ForegroundColor DarkGray
}

Write-Host "==> [3/5] Installing tarball into examples/consumer" -ForegroundColor Cyan
Push-Location $consumer
try {
  if (Test-Path "node_modules") { Remove-Item "node_modules" -Recurse -Force }
  # --no-package-lock: the file: tarball integrity changes on every pack, so a
  # committed lockfile would go stale and fail with EINTEGRITY. The consumer
  # project is private verification scaffolding, not a published artifact.
  npm install --no-fund --no-audit --ignore-scripts --no-package-lock
  if ($LASTEXITCODE -ne 0) { throw "consumer npm install failed" }

  Write-Host "==> [4/5] Consumer typecheck + build" -ForegroundColor Cyan
  npm run typecheck
  if ($LASTEXITCODE -ne 0) { throw "consumer typecheck failed" }
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "consumer build failed" }

  Write-Host "==> [5/5] Public boundary & usage verification" -ForegroundColor Cyan
  npm run verify
  if ($LASTEXITCODE -ne 0) { throw "consumer verify failed" }
}
finally {
  Pop-Location
}

Write-Host ""
Write-Host "Consumer verification completed successfully." -ForegroundColor Green
Write-Host "Tarball: $tgz"
