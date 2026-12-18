## Preferences

- Lead with the answer, not the reasoning — keep responses short and direct
- When making changes, prefer atomic commits over large batches
- Default to TypeScript when the language isn't specified or obvious from context
- When a task has multiple reasonable interpretations, ask — do NOT guess

## Philosophy

- No speculative features — only build what's needed now
- No premature abstraction — three similar lines beat a premature helper
- Replace, do NOT deprecate — if something is unused, delete it completely
- Clarity over cleverness — straightforward code wins
- Justify new dependencies — prefer the standard library when it's close enough
- Verify at every level — run the linter, the tests, the build

## Commit conventions

- Use [Conventional Commits](https://www.conventionalcommits.org) with scope when applicable
- PR titles follow the same Conventional Commits format, since squash and merge makes the title the commit message
- Keep descriptions under 72 characters, imperative mood
- One logical change per commit
- NEVER push directly to main/master — use feature branches
- NEVER commit secrets, credentials, or tokens
- Chains of dependent PRs are GitHub stacked PRs (`gh extension install github/gh-stack`): create them with `gh stack init`/`gh stack submit`, or link existing PRs bottom to top with `gh stack link <pr> <pr> ...`. After a lower PR merges, update the rest with `gh stack sync` locally (it rebases with your own signing), not the website's "Rebase stack" button, which makes unsigned commits
- `--amend --no-edit` is ONLY for fixing a typo or mistake in the immediately preceding commit (same logical concern). Follow-up changes — even small ones — ALWAYS get a new commit.

## Naming

- Do NOT use abbreviations for variable names — spell them out for clarity (exceptions: universally understood short forms like `args`, `ctx`, `err`, `i`, `j`, `params`, `props`, `ref`)

## Hard limits

- 50 lines per function max
- 250 lines per file max
- 5 positional parameters max
- Fix every warning from every tool; inline-ignore only with a justification comment

## Comments

- Only add a comment when it explains _why_, not _what_
- Do NOT comment self-evident operations, duplicate adjacent log messages, section headers that just name the variable/block below them, or separator lines (e.g. `// ---`)
- Use JSDoc (`/** */`) for exported functions, public methods, and interface fields
- Inline `//` on the line above the code, except for unit-clarifying suffixes like `// 24 hours`
- Capitalize the first word; end sentences with a period

## Tool usage

- NEVER use `cat`, `head`, `tail`, or `sed` via Bash to read or edit files — use the Read and Edit tools
- NEVER use `grep` or `rg` via Bash — use the Grep tool
- NEVER use `find` or `ls` via Bash to search for files — use the Glob tool
- Reserve Bash for commands that genuinely require shell execution (git, npm, build tools, etc.)
- Always use `git branch -D` when deleting branches — squash & merge leaves them "unmerged" to git
- NEVER use Herdr's `homelab` or `dev` machines (`hc … --on homelab|dev`, `homelab/…` or `dev/…` terminals) unless I explicitly ask — they are the PC and its dev container, which hold personal projects that must not mix with work
- NEVER send Slack messages — save them as drafts for me to review and send, without asking first. Exception: messages to my own DM (user ID `UQM603U7L`) may be sent directly

## Worktrees

- Worktree directory: `.worktrees/` (local to each project root)
- ALWAYS make changes to a repo in a new worktree, branched from the up-to-date default branch (`git fetch` first) — NEVER in the main checkout, which other sessions share. Reading and exploring don't need one
- Remove a worktree you created when its work ends: a throwaway one (a baseline, an experiment) before the task's final answer, a branch's after its PR merges. Never remove one you didn't create, or one with uncommitted changes, without asking
