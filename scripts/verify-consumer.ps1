# Local consumer verification for nexa-ui.
# Runs entirely offline against the built tarball: build:lib -> npm pack ->
# install into examples/consumer -> typecheck -> build -> boundary checks.
# No npm publish, no network once dependencies are installed.

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$tgz = Join-Path $repoRoot "nexa-ui-0.1.0.tgz"
$consumer = Join-Path $repoRoot "examples\consumer"

Write-Host "==> [1/5] Building component library (npm run build:lib)" -ForegroundColor Cyan
npm run build:lib
if ($LASTEXITCODE -ne 0) { throw "build:lib failed" }

Write-Host "==> [2/5] Packing tarball (npm pack --ignore-scripts)" -ForegroundColor Cyan
if (Test-Path $tgz) { Remove-Item $tgz -Force }
npm pack --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw "npm pack failed" }
if (-not (Test-Path $tgz)) { throw "tarball not produced: $tgz" }
Write-Host "    produced: $tgz"

Write-Host "==> [3/5] Installing tarball into examples/consumer" -ForegroundColor Cyan
Push-Location $consumer
try {
  if (Test-Path "node_modules") { Remove-Item "node_modules" -Recurse -Force }
  npm install --no-fund --no-audit --ignore-scripts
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
