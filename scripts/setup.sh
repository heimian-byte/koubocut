#!/usr/bin/env bash
set -euo pipefail

# koubocut 跨电脑一键初始化脚本（macOS / Linux）
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKIP_MODEL=false
INSTALL_TEMPLATE_DEPS=false

for arg in "$@"; do
  case "$arg" in
    --skip-model) SKIP_MODEL=true ;;
    --install-template-deps) INSTALL_TEMPLATE_DEPS=true ;;
  esac
done

echo "=== koubocut Setup (macOS / Linux) ==="
echo "RepoRoot: $REPO_ROOT"

for tool in node npm ffmpeg python3; do
  if command -v "$tool" >/dev/null 2>&1; then
    echo "[OK] $tool found"
  else
    echo "[WARN] $tool is missing from PATH. Please install it before rendering."
  fi
done

echo ""
echo "Installing Python packages (numpy, scipy, pillow, onnxruntime, faster-whisper)..."
python3 -m pip install --upgrade numpy scipy pillow onnxruntime faster-whisper

if [ "$SKIP_MODEL" = false ]; then
  MODELS_DIR="$REPO_ROOT/models"
  mkdir -p "$MODELS_DIR"
  MODEL_PATH="$MODELS_DIR/rvm_mobilenetv3_fp32.onnx"
  if [ -f "$MODEL_PATH" ]; then
    echo "[OK] RVM model already exists: $MODEL_PATH"
  else
    URL="https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_mobilenetv3_fp32.onnx"
    echo "Downloading RVM MobileNetV3 ONNX model (~15 MB)..."
    curl -L "$URL" -o "$MODEL_PATH"
    echo "[OK] Downloaded RVM model to $MODEL_PATH"
  fi
fi

if [ "$INSTALL_TEMPLATE_DEPS" = true ]; then
  echo ""
  echo "Installing Remotion template npm dependencies..."
  (cd "$REPO_ROOT/resources/remotion-template" && npm install)
fi

echo ""
echo "[DONE] koubocut setup complete!"
