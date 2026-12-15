# Start both Rust Axum API (port 8080) and Next.js Frontend (port 3000)
$ErrorActionPreference = "Stop"
$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"

$rustExe = Join-Path $PSScriptRoot "backend\target\release\bd-jobs-api.exe"
if (-not (Test-Path $rustExe)) {
    Write-Host "Building Rust backend in release mode..." -ForegroundColor Cyan
    Push-Location (Join-Path $PSScriptRoot "backend")
    cargo build --release
    Pop-Location
}

Write-Host "Starting Rust Axum API on http://127.0.0.1:8080 ..." -ForegroundColor Green
$rustProc = Start-Process -FilePath $rustExe -PassThru -NoNewWindow

try {
    Write-Host "Starting Next.js Frontend on http://localhost:3000 ..." -ForegroundColor Cyan
    Push-Location (Join-Path $PSScriptRoot "frontend")
    npm run dev
} finally {
    Pop-Location
    if ($rustProc -and -not $rustProc.HasExited) {
        Write-Host "Stopping Rust API..." -ForegroundColor Yellow
        Stop-Process -Id $rustProc.Id -Force
    }
}
