## Commands

- `./bootstrap.sh` — symlink dotfiles to `~` (prompts for confirmation; use `-f` to skip)
- `./install.sh` — install Homebrew, Brewfile, runtimes (Node.js, Bun, pnpm, Python, Rust, Java, Foundry via mise), then runs bootstrap
- `./macos.sh` — apply macOS user defaults (no sudo required)

## Architecture

- Dotfiles are **symlinked** from this repo to `~` via `bootstrap.sh`
- Directories with runtime state (`.ssh`) are NOT symlinked wholesale — only individual config files inside them are
- Machine-specific config goes in untracked local files, not in the repo

## Key files

- `.zshrc` — shell config, sources `.path`, `.exports`, `.aliases`, `.extra`
- `.extra` — machine-specific env vars and secrets (not tracked)
- `.gitconfig` — shared git config, uses `[include]` for `~/.gitconfig.local`
- `.gitconfig.local` — machine-specific git identity and signing key (not tracked)
- `.duti` — default app associations (applied by `install.sh` via `duti`)
- `.config/starship.toml` — prompt theme
- `bootstrap.sh` — symlinks dotfiles to `~`
- `install.sh` — installs Homebrew, Brewfile, runtimes via mise
- `Brewfile` — Homebrew packages and casks
- `macos.sh` — macOS defaults
- `.config/herdr-app/mods/claude-history/` — Herdr sidebar panel listing closed Claude sessions in the selected space; click runs `claude --resume`. It also names each Claude's tab after its `/rename`, so the name survives a restart, and after a herdr-core restart offers to resume every Claude session the restart closed. Runs from the `claude-history` block in `layouts/olistic.json`; tests in `tests/herdr-claude-history/`
- `.config/herdr-app/mods/sun-theme/` — Herdr mod that shows the light theme while the sun is up and the dark one otherwise. Runs from the `work-bottom` block in `layouts/olistic.json`; tests in `tests/herdr-sun-theme/`
- `.local/bin/send-to` — copies files from the Mac into `inbox/` on the PC, in its dev container or in the PC's personal Chrome
- `.local/bin/fetch-from` — the reverse: copies files from the PC, the dev container or the PC's personal Chrome into `~/Downloads`
- `Library/Services/*.workflow` — Finder quick actions that run `send-to`, symlinked only on macOS
- `.githooks/pre-commit` — gitleaks secret scan, shared by every repo via `core.hooksPath`
- `.github/workflows/lint.yml` — shellcheck, zsh parse-check, JSON validation, secret scan

## Gotchas

- `install.sh` is bash; `bootstrap.sh` is zsh — don't mix syntax assumptions
- `.duti` application silently no-ops if `duti` isn't installed yet (it's in the Brewfile, so it works on full `install.sh` runs)
- `core.hooksPath` is global, so `.githooks/pre-commit` runs in **every** repo. Repos that set their own `core.hooksPath` (husky) override it, but repos relying on `.git/hooks/` will not run those hooks
- The pre-commit hook no-ops with a warning when `gitleaks` is missing, so a machine without it silently loses secret scanning
- A change of `appearance` in `.config/herdr-app/settings.json` never shows in git: the `herdr-appearance` filter in `.gitconfig` always records `"light"`, because the sun-theme mod flips it twice a day
- Herdr mods are symlinked as whole folders: Herdr resolves a mod's imports to their real paths and rejects any outside the mod's folder, so linking file by file breaks them

## Conventions

- Shell functions and variables use `snake_case`
- Zsh `setopt` options use `snake_case` (e.g. `append_history`)
- Git config keys use canonical camelCase (e.g. `autoSquash`, `autoStash`)

## Code Review Rules

This repo is public.

- A secret, token, email address, host name or IP address committed instead of
  kept in an untracked local file (`.extra`, `.gitconfig.local`).
- A directory with runtime state symlinked wholesale instead of file by file.
- A change to `.githooks/` that could block commits or skip the secret scan in
  every repo.
- Bash syntax in zsh files, or zsh syntax in bash files.
- A file added without its entry in `bootstrap.sh` or `.github/workflows/lint.yml`
  when it needs one.
