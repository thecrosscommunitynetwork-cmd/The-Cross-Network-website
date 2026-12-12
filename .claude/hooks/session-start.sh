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

# Third-party skills too large to commit: cloned at a pinned commit into .claude/skills
# (gitignored). Re-cloned only when the pinned commit changes.
install_skill() { # name repo commit subdir
  local name=$1 repo=$2 commit=$3 sub=$4 dest=".claude/skills/$1"
  [ "$(cat "$dest/.pinned-commit" 2>/dev/null)" = "$commit" ] && return 0
  local tmp; tmp=$(mktemp -d)
  git -C "$tmp" init -q && git -C "$tmp" remote add origin "https://github.com/$repo.git" \
    && git -C "$tmp" fetch -q --depth 1 origin "$commit" && git -C "$tmp" checkout -q FETCH_HEAD \
    && rm -rf "$dest" && cp -r "$tmp/$sub" "$dest" && rm -rf "$dest/.git" \
    && cp "$tmp/LICENSE" "$dest/LICENSE.upstream" 2>/dev/null; echo "$commit" > "$dest/.pinned-commit"
  rm -rf "$tmp"
}
install_skill last30days mvanhorn/last30days-skill 3c8e96b510eff2d42de2b87468ea3210670a10b9 skills/last30days || echo "last30days skill install failed" >&2
install_skill huashu-art-motion alchaincyf/huashu-art-motion ca7faa69ef7fd4e811a097ed4363d04810767157 . || echo "huashu-art-motion skill install failed" >&2

# Quant/backtesting Python libraries (vectorbt, qlib) in .venv-quant
if ! .venv-quant/bin/python -c "import vectorbt, qlib" 2>/dev/null; then
  uv venv -q --allow-existing .venv-quant --python 3.11 && uv pip install -q --python .venv-quant/bin/python -r requirements-quant.txt \
    || echo "quant libraries install failed" >&2
fi

# Keep uv-installed tools on PATH for the whole session
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$CLAUDE_ENV_FILE"
fi
