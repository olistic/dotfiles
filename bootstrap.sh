#!/usr/bin/env zsh

DOTFILES_DIR="$(cd "$(dirname "${0}")" && pwd)"

# Files and directories to symlink to ~.
SYMLINKS=(
  .aliases
  .duti
  .editorconfig
  .exports
  .gitconfig
  .githooks
  .gitignore
  .hushlogin
  .path
  .tmux.conf
  .vim
  .vimrc
  .zshrc
)

# Files to symlink inside directories that hold runtime state (keys, caches).
# These directories must not be symlinked wholesale.
DIR_SYMLINKS=(
  .claude/CLAUDE.md
  .claude/settings.json
  .config/ghostty/config
  .config/herdr-app/layouts/reading.json
  .config/herdr-app/mods/claude-history/chevron-down.svg
  .config/herdr-app/mods/claude-history/chevron-up.svg
  .config/herdr-app/mods/claude-history/claude.js
  .config/herdr-app/mods/claude-history/main.js
  .config/herdr-app/mods/claude-history/mod.json
  .config/herdr-app/settings.json
  .config/herdr-app/themes/rose-pine-dawn.json
  .config/herdr-app/themes/rose-pine.json
  .config/starship.toml
  .config/zed/keymap.json
  .config/zed/settings.json
  .local/bin/fetch-from
  .local/bin/herdr-dev-via
  .local/bin/send-to
  .ssh/config
)

# Finder quick actions, only on macOS: the dev container runs this script too.
if [[ "$OSTYPE" == darwin* ]]; then
  DIR_SYMLINKS+=(
    "Library/Services/Send to chrome.workflow"
    "Library/Services/Send to dev.workflow"
    "Library/Services/Send to homelab.workflow"
  )
fi

symlink() {
  local target="$1" link="$2"

  if [[ -L "$link" && "$(readlink "$link")" == "$target" ]]; then
    return
  fi

  [[ -e "$link" || -L "$link" ]] && rm -rf "$link"
  ln -sv "$target" "$link"
}

do_it() {
  for item in "${SYMLINKS[@]}"; do
    symlink "$DOTFILES_DIR/$item" "$HOME/$item"
  done

  for item in "${DIR_SYMLINKS[@]}"; do
    mkdir -p "$HOME/$(dirname "$item")"
    symlink "$DOTFILES_DIR/$item" "$HOME/$item"
  done

  source ~/.zshrc
}

if [[ "$1" == "-f" ]]; then
  do_it
else
  echo -n "This will replace dotfiles in your home directory with symlinks. Are you sure? (y/n) "
  read -k 1 overwrite
  if [[ "$overwrite" =~ ^[Yy]$ ]]; then
    echo ""
    do_it
  fi
fi
unset do_it
