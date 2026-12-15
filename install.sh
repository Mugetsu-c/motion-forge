#!/usr/bin/env sh
# motion-forge installer (macOS / Linux / WSL). Usage:
#   ./install.sh               copy into ~/.agents/skills/motion-forge and link it for every agent found
#   ./install.sh --link        link to this folder instead of copying (for skill authors)
#   ./install.sh --project DIR install into DIR/.agents/skills + DIR/.claude/skills only
set -eu
SRC=$(cd "$(dirname "$0")" && pwd)
MODE=copy; ROOT="$HOME"; PROJECT=""
while [ $# -gt 0 ]; do case "$1" in
  --link) MODE=link ;; --project) PROJECT=$2; ROOT=$2; shift ;;
  -h|--help) sed -n 2,6p "$0"; exit 0 ;; *) echo "unknown option $1"; exit 1 ;; esac; shift; done

DEST="$ROOT/.agents/skills/motion-forge"
mkdir -p "$(dirname "$DEST")"
if [ "$MODE" = link ]; then
  [ -e "$DEST" ] && [ ! -L "$DEST" ] && { echo "$DEST exists and is not a link; remove it first"; exit 1; }
  ln -sfn "$SRC" "$DEST"
elif [ "$SRC" != "$DEST" ]; then
  mkdir -p "$DEST"
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --delete --exclude node_modules --exclude '.git' --exclude '.mf-queue' "$SRC/" "$DEST/"
  else
    rm -rf "$DEST"; mkdir -p "$DEST"; (cd "$SRC" && tar --exclude node_modules --exclude .git -cf - .) | (cd "$DEST" && tar -xf -)
  fi
fi
echo "skill: $DEST"

link() {  # link the canonical copy into an agent's skills folder if that agent is present (or always for --project)
  dir=$1; [ -n "$PROJECT" ] || [ -d "$(dirname "$dir")" ] || return 0
  mkdir -p "$dir"; [ -e "$dir/motion-forge" ] && [ ! -L "$dir/motion-forge" ] && { echo "skip $dir/motion-forge (exists, not a link)"; return 0; }
  ln -sfn "$DEST" "$dir/motion-forge"; echo "linked: $dir/motion-forge"
}
link "$ROOT/.claude/skills"                       # Claude Code
if [ -z "$PROJECT" ]; then
  link "$HOME/.gemini/config/skills"              # Antigravity IDE (Codex, Gemini CLI, Antigravity CLI read ~/.agents/skills)
  link "$HOME/.cursor/skills"                     # Cursor
fi

if command -v npm >/dev/null 2>&1; then (cd "$DEST/engine" && npm install --no-audit --no-fund --silent) && echo "engine: npm packages installed"
else echo "npm not found: install Node.js 18+ (https://nodejs.org), then: cd $DEST/engine && npm install"; fi

PY=$(command -v python3 || command -v python || true)
if [ -n "$PY" ]; then "$PY" "$DEST/scripts/mf.py" doctor; else echo "python3 not found: install Python 3.9+"; fi
echo "Next: ask your agent \"make a motion video about …\" (or run: python3 $DEST/scripts/mf.py doctor --fix)"
