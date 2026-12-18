# Load the shell dotfiles, and then some:
# * ~/.extra can be used for other settings you don't want to commit.
for file in ~/.{path,exports,aliases,extra}; do
  [ -r "$file" ] && [ -f "$file" ] && source "$file";
done;
unset file;

# Append to the Zsh history file, rather than overwriting it.
setopt append_history;
# Share history across all sessions.
setopt share_history;
# Remove older duplicate entries from history.
setopt hist_ignore_all_dups;
# Omit commands that begin with a space from history.
setopt hist_ignore_space;

# Enable some Zsh features:
# * `autocd`, e.g. `**/qux` will enter `./foo/bar/baz/qux`.
# * Recursive globbing, e.g. `echo **/*.txt`.
for option in autocd extendedglob; do
  setopt $option 2> /dev/null;
done;

# Make Homebrew installation available. Also exports $HOMEBREW_PREFIX, which
# the plugin paths below reuse instead of forking `brew --prefix` again.
# Linux (the PC's dev container) has no Homebrew: its packages live in /usr.
[[ -x /opt/homebrew/bin/brew ]] && eval "$(/opt/homebrew/bin/brew shellenv)"
ZSH_PLUGIN_DIR="${HOMEBREW_PREFIX:-/usr}/share"

# The Claude Code GitHub plugin's MCP server reads this token. Reuse the
# gh login so each machine's token keeps its own access limits. Must run
# after Homebrew setup: on macOS, gh lives under $HOMEBREW_PREFIX.
if command -v gh > /dev/null && token="$(gh auth token 2> /dev/null)"; then
  export GITHUB_PERSONAL_ACCESS_TOKEN="$token"
fi
unset token

# Initialize the completion system.
autoload -Uz compinit; compinit

# Case-insensitive completion.
zstyle ':completion:*' matcher-list 'm:{a-zA-Z}={A-Za-z}'

# Name the machine in the prompt when it isn't the one in front of me: the Mac
# and the PC's dev container share these dotfiles and look the same otherwise.
# `podman exec` sets no $SSH_CONNECTION, hence the check for a container.
if [[ -n "$SSH_CONNECTION" || -f /run/.containerenv ]]; then
  export SHOW_HOSTNAME=1
fi

# Initialize the prompt.
eval "$(starship init zsh)"

# Zsh plugins.
source $ZSH_PLUGIN_DIR/zsh-autosuggestions/zsh-autosuggestions.zsh

# Activate mise (manages Node.js, Python, Rust, Java, etc.).
eval "$(mise activate zsh)"

# Initialize fzf (fuzzy finder: Ctrl+T files, Ctrl+R history, Alt+C dirs).
source <(fzf --zsh)
export FZF_DEFAULT_COMMAND='fd --type f --hidden --exclude .git'
export FZF_CTRL_T_COMMAND="$FZF_DEFAULT_COMMAND"
export FZF_ALT_C_COMMAND='fd --type d --hidden --exclude .git'

# Initialize zoxide (smarter cd).
eval "$(zoxide init zsh)"

# Must be sourced last: it wraps ZLE widgets, including the ones fzf binds
# to Ctrl+R, Ctrl+T and Alt+C above.
source $ZSH_PLUGIN_DIR/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh
