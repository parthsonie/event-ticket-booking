# COMMIT_GUIDE.md — Rule-based commits (you run git, the agent coaches)

The agent is **not connected to your GitHub**, so:
- The **agent never runs** `git commit` / `git push`. It prints a **Commit Checkpoint** with exact commands.
- **You** copy-paste those commands in your terminal (PowerShell, CMD, or Git Bash all work — commands use double quotes).
- Nothing counts until it is committed. Uncommitted work is **not** in your submission.

## 1. One-time setup (do this before the first commit)

```bash
# inside your NEW project folder (fresh repo — required by the assessment)
git init -b main
git config user.name "Your Full Name"
git config user.email "your-github-email@example.com"
git config commit.template .gitmessage       # pre-fills the message shape
git config core.hooksPath .githooks          # turns on the commit-message checker
```

Connect to GitHub (only once):
1. On github.com click **New repository** → name it (e.g. `event-ticket-booking`) → **public** (or keep private and submit a bundle) → **do not** tick "Add README/.gitignore" → Create.
2. Then:
```bash
git remote add origin https://github.com/<your-username>/event-ticket-booking.git
git add AGENTS.md CLAUDE.md DESIGN.md .gitignore .gitmessage .githooks docs prompts
git commit -m "docs: add agent rules, design system and requirements" -m "Used AI to draft the rule files; I reviewed and adjusted the stack and design choices." -m "Co-authored-by: Claude <noreply@anthropic.com>"
git push -u origin main
```
On Windows, if the hook does not run, make sure you use **Git for Windows** (it ships Git Bash, which runs hooks).

## 2. The 8-step loop (repeat for every checkpoint)

1. Agent finishes ONE small step and prints **COMMIT CHECKPOINT #n**.
2. You run the tests the agent names. Does the result match "Tests now"?
   - RED → exactly the expected test fails, for the right reason (read the failure message!).
   - GREEN / REFACTOR → everything passes.
3. If it doesn't match: **don't commit**; tell the agent what you see.
4. Run `git status` → check only the intended files are listed.
5. Run `git add <the files listed>` (never blind `git add .`).
6. Run the `git commit ...` command from the checkpoint.
7. If the hook rejects it, fix the first line and retry (see §4).
8. Run `git log --oneline -1`, tell the agent **"committed"**, and it moves on.

Push with `git push` after every GREEN/REFACTOR, and **always at the end of a session**.

## 3. Message rules

```
<type>(<scope>): <subject>        ← line 1, ≤ 60 chars, lowercase start, imperative, no full stop

<body: what changed and why. How AI helped. What I wrote by hand.>

Co-authored-by: Claude <noreply@anthropic.com>
```

| Type | Use for | TDD colour |
|---|---|---|
| `test` | adding/changing tests only | 🔴 RED |
| `feat` | smallest code that makes the test pass | 🟢 GREEN |
| `refactor` | clean-up, no behaviour change | 🔵 REFACTOR |
| `fix` | bug fix (write a failing test first → `test`, then `fix`) | 🟢 |
| `docs` | README, docs, comments only | – |
| `chore` | setup, config, dependencies, scaffolding | – |
| `style` | formatting / UI styling with no logic change | – |
| `build` / `ci` | build tooling, pipelines | – |

Scopes (use one): `auth`, `events`, `bookings`, `search`, `admin`, `db`, `api`, `ui`, `ui-kit`, `tests`, `docs`, `setup`.

Multiple `-m` flags create separate paragraphs, so the trailer ends up in the right place:

```bash
git commit -m "test(bookings): reject booking when tickets exceed seats" -m "Wrote the failing test with AI help drafting the arrange/act/assert; I chose the edge cases (0, -1, 2.5, too many)." -m "Co-authored-by: Claude <noreply@anthropic.com>"
```

Commit **without** the trailer only for work where you did not use AI at all.

## 4. If something goes wrong (no history rewriting!)

| Problem | Do this |
|---|---|
| Hook says "COMMIT REJECTED" | Read the example it prints; rerun commit with a corrected first line. Nothing was committed, so nothing is lost. |
| Forgot a file | Make a **new** small commit (`chore(...)` or `fix(...)`). Do not amend. |
| Committed a secret (`.env`) | Stop. Tell the agent. Rotate the secret, then add it to `.gitignore` and remove it with `git rm --cached .env` in a new commit. |
| Wrote wrong message | Leave it. Honest history is the goal; make the next one right. |
| Not sure what changed | `git status`, then `git diff` (unstaged) or `git diff --staged` (staged). |
| Want to undo uncommitted edits to one file | Ask the agent first; `git restore <file>` permanently discards them. |

Forbidden: `--amend`, `rebase`, `reset --hard`, `push --force`, squash.

## 5. Example: a healthy history for one feature

```
test(events): reject duplicate event code on create        🔴
feat(events): enforce unique event code when creating      🟢
test(events): reject duplicate event code on update        🔴
feat(events): enforce unique event code when updating      🟢
refactor(events): move event code lookup into repository   🔵
docs: note unique event code decision in interview prep    
```

## 6. Final submission checklist

- [ ] `git status` is clean (everything committed)
- [ ] `git log --oneline` shows RED/GREEN/REFACTOR rhythm
- [ ] Every AI-assisted commit has the `Co-authored-by` trailer
- [ ] `prompts/` contains raw exports of every AI session
- [ ] README has "My AI Usage", setup steps, screenshots, test report
- [ ] **Either** push to a public GitHub repo **or** create the bundle:
```bash
git bundle create <your-full-name>.bundle --all
git bundle verify <your-full-name>.bundle      # must say the bundle is okay
```
