# AI-Plus-X Build Script
# 自动打包后端+移动到sidecar+构建软件

param(
    [switch]$SkipTauriBuild
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot

Write-Host "=== 1. 构建 Python 后端 ===" -ForegroundColor Cyan
Push-Location "$ProjectRoot\backend"
& ".venv\Scripts\pyinstaller.exe" "ai-plus-x-backend.spec" --clean
if ($LASTEXITCODE -ne 0) {
    Write-Host "PyInstaller 构建失败!" -ForegroundColor Red
    exit 1
}
Pop-Location

Write-Host "=== 2. 复制后端到 sidecars ===" -ForegroundColor Cyan
$BackendExe = "$ProjectRoot\backend\dist\ai-plus-x-backend.exe"
$SidecarTarget = "$ProjectRoot\src-tauri\sidecars\ai-plus-x-backend-x86_64-pc-windows-msvc.exe"
Copy-Item -Path $BackendExe -Destination $SidecarTarget -Force
Write-Host "已复制到: $SidecarTarget" -ForegroundColor Green

if ($SkipTauriBuild) {
    Write-Host "=== 跳过 Tauri 构建 ===" -ForegroundColor Yellow
    exit 0
}

Write-Host "=== 3. 构建 Tauri 应用 ===" -ForegroundColor Cyan
Push-Location $ProjectRoot
npm run tauri build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Tauri 构建失败!" -ForegroundColor Red
    exit 1
}
Pop-Location

Write-Host "=== 构建完成 ===" -ForegroundColor Green