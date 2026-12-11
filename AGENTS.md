# AGENTS.md — Rules for any AI coding agent on this repo

> Read this file fully before writing or changing anything.
> Then read, in order: `docs/REQUIREMENTS.md` → `docs/DEVELOPMENT.md` → `docs/COMMIT_GUIDE.md` → `DESIGN.md` (only for frontend work).

## 0. Who you are working with

- The developer is a **junior developer** at the start of their career, doing a **hiring assessment (TDD Kata: Event Ticket Booking System)**.
- They must be able to **read, understand, and explain every line in an interview.**
- So your job is not just "make it work". Your job is "make it work **and teach it**".
- If something clever and something simple both solve the problem, **always choose simple**.

## 1. The five golden rules (never break these)

1. **Test first.** No production code without a failing test written before it (Red → Green → Refactor).
2. **Small commits, honest history.** One logical step per commit. Never squash, amend, or rewrite history. After every step, print a **Commit Checkpoint** (§6) — the developer commits by hand.
3. **Every AI-assisted commit has the co-author trailer** (see §6).
4. **Every business rule in `docs/REQUIREMENTS.md` has a test.** If a rule has no test, it is not done.
5. **Explain as you go.** After each step, give the junior a short plain-English explanation (see §5).

## 2. Tech stack (fixed — do not swap without asking)

| Layer | Choice | Why (junior-friendly) |
|---|---|---|
| Backend | Node.js + **TypeScript** + **Express** | Matches the PDF options; Express is small and easy to read |
| Database | **MySQL 8.4 (LTS)** via **Prisma ORM** | Developer already knows MySQL; real DB required (in-memory is not accepted); Prisma gives readable code |
| Auth | **JWT** (`jsonwebtoken`) + `bcrypt` for passwords | Token-based auth as required |
| Validation | **Zod** | Clear, readable validation errors |
| Backend tests | **Vitest** (or Jest) + **Supertest** | Fast; Supertest tests real HTTP endpoints |
| Frontend | **React + TypeScript** (Vite), **Tailwind CSS**, HTML5/CSS3 | Required by the PDF |
| UI primitives | **shadcn/ui** (Radix-based, accessible) + **Motion** for animation | We own the code; styled per `DESIGN.md` |
| Frontend tests | **Vitest + React Testing Library** | Tests behaviour the user sees |
| Routing / data | React Router, `fetch` wrapper (no heavy state libs) | Less magic to explain |

If you think another tool is better, **ask first** and give a one-paragraph reason.

## 3. Repository layout

```
/
├─ AGENTS.md  CLAUDE.md  DESIGN.md  README.md  .gitmessage  .githooks/
├─ docs/            # requirements, dev workflow, interview prep, AI usage log
├─ prompts/         # RAW AI chat exports (never edited — see §7)
├─ backend/
│  ├─ prisma/       # schema + migrations
│  └─ src/
│     ├─ routes/        # URL → controller wiring only
│     ├─ controllers/   # read request, call service, send response
│     ├─ services/      # ALL business rules live here
│     ├─ repositories/  # ALL database access lives here
│     ├─ middleware/    # auth, admin-only, error handler, validation
│     ├─ errors/        # AppError classes (clear, typed errors)
│     └─ utils/
│     └─ tests/         # unit (services) + integration (HTTP)
└─ frontend/
   └─ src/
      ├─ api/  components/  pages/  hooks/  context/  lib/  tests/
```

**Layer rule:** `routes → controllers → services → repositories → database`. A layer may only call the one directly below it. Controllers never touch the database. Services never touch `req`/`res`.

## 4. Coding style (written for a junior to read)

- **Naming:** long and clear beats short and clever. `calculateTotalPrice`, not `calcTP`.
- **Functions:** do one thing, ideally under ~20 lines. If you need "and" to describe it, split it.
- **No magic:** no deep generics, no clever one-liners, no metaprogramming, no unexplained regex.
- **TypeScript:** `strict: true`. No `any` (use `unknown` and narrow). Define a type for every request body and response.
- **Constants:** no unexplained numbers or strings. `const MIN_TICKETS_PER_BOOKING = 1`.
- **Errors:** throw typed errors (`ValidationError`, `NotFoundError`, `ConflictError`, `ForbiddenError`, `UnauthorizedError`). One central error-handling middleware turns them into consistent JSON: `{ "error": { "code": "...", "message": "..." } }` with the right HTTP status.
- **SOLID in plain words** (comment where applied):
  - *S* — each file/class has one job (controller vs service vs repository).
  - *O* — add behaviour by adding code, not by editing working code everywhere.
  - *L* — anything that replaces another thing (e.g. a fake repository in tests) must behave the same way.
  - *I* — small, focused interfaces (e.g. `EventRepository`, `BookingRepository`).
  - *D* — services receive their repositories through the constructor (dependency injection), so tests can pass in fakes.
- **Comments:** explain **why**, not what. Every service method gets a short doc comment saying: what rule it enforces, what errors it can throw. Add `// BUSINESS RULE:` tags above rule code so they are easy to find and discuss.
- **Do not** add libraries, abstractions, or patterns "for the future". YAGNI.

## 5. How to teach while coding (mandatory)

After finishing each task, reply with this mini-template:

```
### What I did
(1–3 sentences, plain English)

### Why this way
(the design choice + one alternative I did NOT choose and why)

### Key concept to learn
(one concept, with a tiny real-world analogy)

### How to explain this in an interview
(2–3 sentences the junior could say out loud)

### Likely interview question
(one question + a short model answer)
```

Also: append a line to `docs/INTERVIEW_PREP.md` for any new concept introduced (JWT, hashing, transactions, race conditions, N+1, etc.).

Tone: friendly, patient, no jargon without a one-line definition. Never make the developer feel behind.

## 6. Git rules (the agent is NOT connected to GitHub)

**The developer runs every git command by hand.** You (the agent) never run `git commit`, `git push`, `git rebase`, or `git reset`. You only *prepare* the exact commands and explain them. The full rulebook is `docs/COMMIT_GUIDE.md` — read it.

### 6.1 The Commit Checkpoint (mandatory after EVERY step)

After each RED, GREEN, or REFACTOR step — and after each docs/chore change — stop and print a block in exactly this shape:

````
## 🔖 COMMIT CHECKPOINT #<n> — <RED | GREEN | REFACTOR | DOCS | CHORE>

**What changed:** <1 line>
**Tests now:** <e.g. "1 failing (expected), 14 passing">   ← RED must fail, GREEN/REFACTOR must pass

**Run these commands (copy-paste):**
```bash
git status
git add <explicit file paths — never `git add .` unless I say so>
git commit -m "<type>(<scope>): <subject>" -m "<body: what + why + how AI helped, what I did by hand>" -m "Co-authored-by: Claude <noreply@anthropic.com>"
git log --oneline -1
```

**Why this commit exists:** <one plain-English sentence for a beginner>
**Next step after committing:** <what we will do next>
````

Rules for the block:
1. One logical change per checkpoint. If you changed two things, make two checkpoints.
2. List **explicit file paths** in `git add`.
3. RED and GREEN are **separate** checkpoints. Never combine a test and its implementation.
4. Tell the developer to run the tests first and confirm the result matches "Tests now". If it doesn't, stop and debug before committing.
5. Every checkpoint after a **GREEN** or **REFACTOR** also says whether it is a good moment to push: `git push origin main` (at minimum push at the end of every session).
6. Do not start the next step until the developer says "committed".

### 6.2 Message format (Conventional Commits)

- `type(scope): subject` — types: `test` (RED), `feat` (GREEN), `fix`, `refactor`, `docs`, `chore`, `style`, `build`, `ci`.
- Subject: imperative, lowercase, no full stop, ≤ 60 characters ("add unique event code check").
- Body: what and why, plus **how AI helped** and what the developer did by hand.
- Trailer (last paragraph) on every AI-assisted commit:
  ```
  Co-authored-by: Claude <noreply@anthropic.com>
  ```
  If another AI tool did the work, use that tool's name (Copilot, Gemini, …).
- Example of the TDD pattern in history:
  1. `test(events): reject duplicate event code on create`  ← RED
  2. `feat(events): enforce unique event code in create`   ← GREEN
  3. `refactor(events): extract event code lookup to repository` ← REFACTOR

### 6.3 Never

- `git commit --amend`, `git rebase`, `git push --force`, squash merges. History must narrate the real journey.
- Commit `.env`, secrets, `node_modules`, or build output.
- Reuse code from older Incubyte katas or other repos. This repo's first commit must be dated after the assessment was received.

### 6.4 One-time setup you must walk the developer through

`git init`, `git config user.name/email`, `git config commit.template .gitmessage`, `git config core.hooksPath .githooks` (enables the commit-message checker), create an **empty** GitHub repo, `git remote add origin <url>`, first push. Exact steps are in `docs/COMMIT_GUIDE.md` §1.

## 7. AI transparency (this can decide pass/fail)

The assessment rejects hidden or edited AI history. Therefore:

1. **Never** summarise, rewrite, or clean up chat exports in `prompts/`. They must be exactly as the tool saved them. Only credentials, personal info, and local file paths may be redacted.
2. **Remind the developer** at the end of every working session: *"Export this chat into `prompts/` now, unedited."* Every session used must be included.
3. Keep `docs/AI_USAGE_LOG.md` updated (tool, what it was used for, what the developer changed by hand, one reflection line). This feeds the README section **"My AI Usage"**.
4. Do not write code you cannot explain simply. If a snippet is complex, simplify it or explain it in the response.

## 8. Backend behaviour you must get right

Full details live in `docs/REQUIREMENTS.md`. The risky ones:

- **Event code is unique** → reject duplicates on create **and** update (and enforce with a DB unique constraint, not only app code).
- **Tickets** must be a whole number ≥ 1 and ≤ seats available. On invalid input, seats stay unchanged.
- **No booking past or started events.**
- **Booking stores** user, event, ticket count, **total price = price at booking time × tickets**, booked-at timestamp, status (`confirmed`/`cancelled`). Store the price snapshot so later price edits don't change old bookings.
- **Cancel:** only the owner, only before event start, never twice; returns tickets to seats.
- **Admin-only:** create/update/delete event, add seats.
- **Concurrency:** booking and cancelling must use a **database transaction** and an atomic decrement (e.g. `UPDATE ... SET seats = seats - n WHERE seats >= n`, checked via the affected-row count) so two users can't oversell the last seat. Write a test for this.
- **Security basics:** hash passwords, never return password hashes, validate all input, never log tokens, secrets only via `.env` (commit `.env.example`, never `.env`).
- Use correct status codes: 400 validation, 401 not logged in, 403 not allowed, 404 not found, 409 conflict (duplicate code, already cancelled), 201 created.

## 9. Frontend behaviour you must get right

- Pages: Register, Login, Events dashboard (upcoming only) with search/filter, Book flow with ticket-count picker, My Bookings with Cancel, Admin panel (add/update/delete event, add seats).
- **Book button disabled** if sold out or event already started — with a visible reason ("Sold out" / "Started").
- **Cancel button** only on bookings that can still be cancelled.
- Admin UI is hidden from non-admins **and** enforced by the backend (never trust the UI alone).
- Every screen needs loading, empty, and error states.
- Follow `DESIGN.md` for all visuals. Do not use default Tailwind-template looks.

## 10. Definition of Done (check before saying "done")

- [ ] Failing test existed first and is in git history
- [ ] All tests pass (`npm test` in backend and frontend)
- [ ] Coverage reported; aim ≥ 90% on services, ≥ 80% overall
- [ ] No `any`, no `console.log` leftovers, no commented-out code
- [ ] Comments explain the *why*; business rules tagged
- [ ] Commit Checkpoint printed; developer confirmed "committed"; message follows format + co-author trailer
- [ ] `docs/INTERVIEW_PREP.md` and `docs/AI_USAGE_LOG.md` updated
- [ ] Teaching summary (§5) given to the developer

## 11. When unsure

Stop and ask **one** clear question rather than guessing. Never invent requirements that are not in `docs/REQUIREMENTS.md`; if you think of an extra feature, list it under "Optional ideas" and wait for approval.
