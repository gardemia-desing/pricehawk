#!/usr/bin/env bash
# Pricehawk installer for macOS and Linux.
# Usage:  curl -fsSL https://raw.githubusercontent.com/st9ven/pricehawk/master/install.sh | bash
#
# What it does, nothing more:
#   1. Makes sure Node.js 18+ is installed (uses Homebrew on macOS if you have it).
#   2. Starts Pricehawk, which opens the setup page in your browser.
set -euo pipefail

PACKAGE="github:st9ven/pricehawk"
say() { printf '  %s\n' "$1"; }

printf '\n  \033[38;5;214mpricehawk installer\033[0m\n\n'

node_major() { node -v 2>/dev/null | sed -E 's/^v([0-9]+).*/\1/' || echo 0; }

if [ "$(node_major)" -lt 18 ] 2>/dev/null || ! command -v node >/dev/null 2>&1; then
  say "Pricehawk needs Node.js 18 or newer."
  if [ "$(uname)" = "Darwin" ] && command -v brew >/dev/null 2>&1; then
    say "Installing Node.js with Homebrew…"
    brew install node
  else
    say "Install Node.js LTS from https://nodejs.org, then run this installer again."
    exit 1
  fi
fi
say "Node.js $(node -v) found."

if command -v claude >/dev/null 2>&1; then
  say "Claude Code found: Pricehawk will use your Claude plan."
else
  say "Optional: install Claude Code (https://claude.com/claude-code) and run 'claude' once to sign in."
  say "Pricehawk works without it, and gets written briefs and smarter picks with it."
fi

printf '\n'
say "Starting Pricehawk. Your browser will open the setup page."
say "Keep this terminal open while Pricehawk works. Press Ctrl+C to stop."
printf '\n'
cd "$HOME"
exec npx -y "$PACKAGE" run
