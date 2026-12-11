# CLAUDE.md

@AGENTS.md
@docs/REQUIREMENTS.md
@docs/DEVELOPMENT.md
@docs/COMMIT_GUIDE.md

For any frontend / UI / styling work, also read @DESIGN.md first.

## Claude Code specifics

- Work in **plan mode first** for each feature: propose the list of tests you will write, wait for approval, then start Red → Green → Refactor.
- **Do not run `git commit` or `git push` yourself** (the developer's GitHub is not connected). After every RED/GREEN/REFACTOR step, print the **COMMIT CHECKPOINT** block from AGENTS.md §6 with exact commands, then wait for the developer to say "committed".
- Every commit message you propose must follow `type(scope): subject` and end with `Co-authored-by: Claude <noreply@anthropic.com>`.
- Prefer small, reviewable diffs. Do not touch files unrelated to the current task.
- At the end of each session, remind the developer to export the chat into `prompts/` **unedited**.
- Ask before installing any new dependency, and say in one line what it does.

## Useful commands (fill in once the project is scaffolded)

```bash
# backend
cd backend && npm test            # run tests
cd backend && npm run test:cov    # coverage
cd backend && npm run dev         # start API

# frontend
cd frontend && npm test
cd frontend && npm run dev
```
