<#
.SYNOPSIS
  koubocut 跨电脑一键初始化脚本（Windows PowerShell）
.DESCRIPTION
  1. 检查 Node.js、FFmpeg、Python 环境
  2. 安装 Python 依赖（numpy, scipy, pillow, onnxruntime, faster-whisper）
  3. 按需下载官方 RVM ONNX 模型权重到 models/rvm_mobilenetv3_fp32.onnx
  4. 可选安装 resources/remotion-template 依赖（-InstallTemplateDeps）
#>
param(
    [switch]$SkipModelDownload,
    [switch]$InstallTemplateDeps
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot

Write-Host "=== koubocut Windows Setup ===" -ForegroundColor Cyan
Write-Host "RepoRoot: $RepoRoot"

foreach ($tool in @("node", "npm", "ffmpeg")) {
    if (Get-Command $tool -ErrorAction SilentlyContinue) {
        Write-Host "[OK] $tool found" -ForegroundColor Green
    } else {
        Write-Warning "[MISSING] $tool is not in PATH. Please install it before rendering."
    }
}

$pyCmd = $null
if (Get-Command "python" -ErrorAction SilentlyContinue) {
    $pyCmd = "python"
} elseif (Get-Command "py" -ErrorAction SilentlyContinue) {
    $pyCmd = "py"
}

if ($pyCmd) {
    Write-Host "[OK] Python found ($pyCmd)" -ForegroundColor Green
    Write-Host "`nInstalling Python packages (numpy, scipy, pillow, onnxruntime, faster-whisper)..." -ForegroundColor Yellow
    & $pyCmd -m pip install --upgrade numpy scipy pillow onnxruntime faster-whisper
} else {
    Write-Warning "[MISSING] Neither 'python' nor 'py' found in PATH. Please install Python >= 3.10."
}

if (-not $SkipModelDownload) {
    $modelsDir = Join-Path $RepoRoot "models"
    New-Item -ItemType Directory -Force -Path $modelsDir | Out-Null
    $modelPath = Join-Path $modelsDir "rvm_mobilenetv3_fp32.onnx"
    if (Test-Path $modelPath) {
        Write-Host "[OK] RVM model already exists: $modelPath" -ForegroundColor Green
    } else {
        $url = "https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_mobilenetv3_fp32.onnx"
        Write-Host "Downloading RVM MobileNetV3 ONNX model (~15 MB)..." -ForegroundColor Yellow
        Invoke-WebRequest -Uri $url -OutFile $modelPath
        Write-Host "[OK] Downloaded RVM model to $modelPath" -ForegroundColor Green
    }
}

if ($InstallTemplateDeps) {
    $tplDir = Join-Path $RepoRoot "resources\remotion-template"
    Write-Host "`nInstalling Remotion template npm dependencies..." -ForegroundColor Yellow
    Push-Location $tplDir
    npm install
    Pop-Location
}

Write-Host "`n[DONE] koubocut setup complete!" -ForegroundColor Cyan
