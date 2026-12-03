#!/bin/bash
# Installs the tools this repo's Claude Code setup needs in cloud sessions:
# the graphify CLI (used by the graphify hooks) and the npm packages (HyperFrames).
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# graphify CLI: global tool, installed only when missing or at another version
GRAPHIFY_VERSION=0.9.125
export PATH="$HOME/.local/bin:$PATH"
if ! command -v graphify >/dev/null || [ "$(graphify --version 2>/dev/null | awk '{print $2}')" != "$GRAPHIFY_VERSION" ]; then
  if ! command -v uv >/dev/null; then
    python3 -m pip install --quiet uv
  fi
  uv tool install --force "graphifyy==$GRAPHIFY_VERSION"
fi

# npm packages: run only if the manifests changed since the last successful install
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  npm install --no-audit --no-fund
  sha256sum .claude/hooks/session-start.sh package.json package-lock.json 2>/dev/null > "$hashes" || rm -f "$hashes"
fi

# Keep uv-installed tools on PATH for the whole session
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$CLAUDE_ENV_FILE"
fi
