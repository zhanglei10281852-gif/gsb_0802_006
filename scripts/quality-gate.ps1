# Nexa UI repository quality gate.
#
# This is the SINGLE entry point used by both contributors on Windows and CI.
# It starts from locked dependencies and blocks on each of the required checks:
#   1. locked install (npm ci)
#   2. type checking   (vue-tsc)
#   3. component tests (vitest)
#   4. component library build
#   5. documentation build (VitePress)
#   6. packaged consumer verification (npm pack + isolated install)
#
# It uses no publish credentials, no Docker, no remote build services. Every
# phase calls the same npm script that contributors run directly, so CI and
# local never diverge into two different sets of checks.
#
# Parameters:
#   -SkipInstall   Skip `npm ci` (e.g. when dependencies are already prepared
#                  in CI cache). CI still must run a locked install itself.

param(
  [switch]$SkipInstall
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

function Invoke-Step {
  param(
    [string]$Title,
    [scriptblock]$Action
  )
  Write-Host ""
  Write-Host "============================================================" -ForegroundColor Magenta
  Write-Host " $Title" -ForegroundColor Magenta
  Write-Host "============================================================" -ForegroundColor Magenta
  & $Action
  if ($LASTEXITCODE -ne 0) {
    throw "Step failed (exit $LASTEXITCODE): $Title"
  }
}

$nodeVersion = & node --version
Write-Host "Using Node $nodeVersion at repo: $repoRoot" -ForegroundColor DarkGray

if (-not $SkipInstall) {
  Invoke-Step "[1/6] Locked dependency install (npm ci)" {
    npm ci --no-fund --no-audit
  }
} else {
  Write-Host "==> [1/6] Skipping npm ci (--SkipInstall)" -ForegroundColor DarkGray
}

Invoke-Step "[2/6] Type check (npm run typecheck)" {
  npm run typecheck
}

Invoke-Step "[3/6] Component tests (npm run test)" {
  npm run test
}

Invoke-Step "[4/6] Component library build (npm run build:lib)" {
  npm run build:lib
}

Invoke-Step "[5/6] Documentation build (npm run docs:build)" {
  npm run docs:build
}

# The consumer script normally rebuilds + repacks. The gate already did step 4,
# so reuse that output (and repack here) to keep "component build" a distinct
# blocking stage while still verifying a freshly packed artifact.
Invoke-Step "[6/6] Packaged consumer verification" {
  $tgz = Join-Path $repoRoot "nexa-ui-0.1.0.tgz"
  if (Test-Path $tgz) { Remove-Item $tgz -Force }
  npm pack --ignore-scripts
  if ($LASTEXITCODE -ne 0) { throw "npm pack failed" }
  if (-not (Test-Path $tgz)) { throw "tarball not produced" }
  & powershell -ExecutionPolicy Bypass -File (Join-Path $repoRoot "scripts/verify-consumer.ps1") -SkipBuild
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host " QUALITY GATE PASSED" -ForegroundColor Green
Write-Host " install -> typecheck -> test -> build:lib -> docs:build -> consumer" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
