# olistic's dotfiles

## Installation

Clone the repository wherever you want. (I like to keep it in `~/Projects/dotfiles`, with `~/dotfiles` as a symlink.)

```bash
git clone https://github.com/olistic/dotfiles.git
```

### Install

The installation script will install [Homebrew](https://brew.sh/) with everything in the `Brewfile`, and set up runtimes (Node.js, Python, Rust, Java, Foundry) via [mise](https://mise.jdx.dev).

```bash
./install.sh
```

### Bootstrap

The bootstrapper script will symlink the dotfiles to your home folder.

```bash
source bootstrap.sh
```

### Terminal font

Set your terminal font to **JetBrainsMono Nerd Font** for Starship prompt icons and ligatures. In iTerm2: Settings > Profiles > Text > Font.

### SSH keys

Generate one key per machine, on that machine, and never copy private keys between machines. Use separate keys for authentication and commit signing, so the signing key can be rotated or revoked without losing SSH access.

Authentication key:

```bash
ssh-keygen -t ed25519 -C "your@email.com"
gh ssh-key add ~/.ssh/id_ed25519.pub --title "my-mac (auth)" --type authentication
```

Signing key, with the email you'll commit with as its comment:

```bash
ssh-keygen -t ed25519 -C "your@email.com" -f ~/.ssh/id_ed25519_signing
gh ssh-key add ~/.ssh/id_ed25519_signing.pub --title "my-mac (signing)" --type signing
```

Title GitHub keys `<machine> (<purpose>)`, adding context when the machine name alone is ambiguous (e.g. `matias-mbp exodus (signing)`). For signed commits to show as verified, the commit email must be a verified email on the GitHub account.

Add the signing key to `~/.ssh/allowed_signers` for local signature verification:

```bash
echo "$(git config user.email) namespaces=\"git\" $(cut -d' ' -f1,2 ~/.ssh/id_ed25519_signing.pub)" >> ~/.ssh/allowed_signers
```

### Copying files to and from the PC

`send-to homelab|dev <file>...` copies files into `inbox/` on the PC or in its dev container. In Finder, select files and right-click → Quick Actions → **Send to homelab** or **Send to dev**.

`fetch-from homelab|dev|chrome <path>...` copies files the other way, into `~/Downloads`, and reveals them in Finder. Paths are absolute or relative to the home there, without `~` (e.g. `fetch-from dev Projects/x/out.pdf`); for `chrome`, the personal Chrome on the PC, relative to its Downloads folder (e.g. `fetch-from chrome invoice.pdf`), and only at home. The dev container can't reach the Mac, so copies always start here.

`chrome` logs in as `browser@pc`, the user Chrome runs as, with a key restricted to reading its Downloads folder: set it up as olistic/home's `pc/browser/README.md` says. It works only over the LAN: Tailscale SSH ignores the key's restriction, so the tailnet doesn't let anyone in as `browser`.

Finder can't ask for the key's passphrase, so store it in the keychain once:

```bash
ssh-add --apple-use-keychain ~/.ssh/id_ed25519
```

After the first bootstrap, register the quick actions and restart Finder, which only reads them at launch:

```bash
/System/Library/CoreServices/pbs -update && killall Finder
```

Then right-click a file → Quick Actions → Customize… and enable them.

### Local git config

The shared `.gitconfig` uses `[include]` to pull in `~/.gitconfig.local` for user identity and other machine-specific settings. Create this file on each machine:

```gitconfig
[user]
	name = Your Name
	email = your@email.com
	signingkey = ~/.ssh/id_ed25519_signing.pub
```

### Custom commands

If `~/.extra` exists, it will be sourced along with the other files. You can use this to add commands and environment variables you don't want to commit to a public repository.

### macOS defaults

When setting up a new Mac, you may also want to set some sensible macOS defaults:

```bash
./macos.sh
```

## Thanks to...

- [Mathias Bynens](https://mathiasbynens.be) and his original [dotfiles repository](https://github.com/mathiasbynens/dotfiles).
