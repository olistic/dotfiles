#!/usr/bin/env bash

# Ask for the administrator password upfront
sudo -v

# Keep-alive: update existing `sudo` time stamp until `.macos` has finished
while true; do sudo -n true; sleep 60; kill -0 "$$" || exit; done 2>/dev/null &

###############################################################################
# Install native apps and command-line tools using Homebrew and Cask.         #
###############################################################################

# Install Homebrew if not installed.
if ! which brew > /dev/null; then
  /bin/bash -c "$(curl -fsSL https://raw.github.com/Homebrew/install/HEAD/install.sh)"
fi

# Make Homebrew installation available.
eval "$(/opt/homebrew/bin/brew shellenv)"

# Make sure we’re using the latest Homebrew.
brew update

# Upgrade any already-installed formulae.
brew upgrade

# Install from Brewfile.
brew bundle

# Remove outdated versions from the cellar.
brew cleanup

###############################################################################
# JavaScript runtimes (via mise)                                              #
###############################################################################

# Install and use latest release of Node.js.
mise use --global node@latest

# Install and use latest release of bun.
mise use --global bun@latest

# Install pnpm.
mise use --global pnpm@latest

# Install TypeScript language server. Installed through mise rather than
# `npm install -g` so it survives Node.js upgrades, which relocate the global
# prefix and orphan anything installed into the previous one.
mise use --global npm:typescript-language-server npm:typescript

###############################################################################
# Python (via mise)                                                           #
###############################################################################

# Install and use latest release of Python.
mise use --global python@latest

# Install Python language server.
uv tool install pyright

###############################################################################
# Rust (via mise)                                                             #
###############################################################################

# Install and use latest release of Rust.
mise use --global rust@latest

# Install Rust language server.
rustup component add rust-analyzer

###############################################################################
# Java (via mise)                                                             #
###############################################################################

# Install and use latest release of Java.
mise use --global java@zulu-17

###############################################################################
# Foundry (via mise)                                                          #
###############################################################################

# Install and use latest release of Foundry.
mise use --global foundry@latest

###############################################################################
# Docker Desktop                                                              #
###############################################################################

# Publish container ports on localhost unless a port names another address, so
# a project's database is never reachable from the LAN or another machine by
# default. Docker Desktop ignores daemon.json's "ip" for this; it takes effect
# the next time Docker Desktop starts.
docker_settings=~/Library/Group\ Containers/group.com.docker/settings-store.json
mkdir -p "$(dirname "$docker_settings")"
[[ -f "$docker_settings" ]] || echo '{}' > "$docker_settings"
jq '.PortBindingBehavior = "default-local-port-binding"' "$docker_settings" > "$docker_settings.tmp" \
  && mv "$docker_settings.tmp" "$docker_settings"

###############################################################################
# Dotfiles                                                                    #
###############################################################################

# Install dotfiles.
./bootstrap.sh -f

###############################################################################
# Default applications (via duti)                                             #
###############################################################################

# Apply default app associations.
if command -v duti > /dev/null && [[ -f ~/.duti ]]; then
  while IFS= read -r line; do
    # Skip comments and empty lines.
    [[ "$line" =~ ^#.*$ || -z "$line" ]] && continue
    # Word splitting is intentional: each line holds three duti arguments.
    # shellcheck disable=SC2086
    duti -s $line
  done < ~/.duti
fi
