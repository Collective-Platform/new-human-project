# Rhythm — Agent Context

## Agent Replies

Use ASD-STE100 (Simplified Technical English) when replying to the user.
Use short, direct sentences and approved or simple words where practical.
Keep exact technical terms, code, commands, file paths, quoted text, and names unchanged when needed for correctness.

## What Is This?

**Rhythm** is a bilingual (EN/ZH) Progressive Web App for building healthy habits across three dimensions: Mental, Emotional, and Physical. Community members follow a structured multi-week program of daily devotionals, scripture readings, mood logs, and exercises. Deployed on Vercel; installable as a mobile PWA.

---

## Stack

- **Next.js 16.2** ⚠️ — APIs, conventions, and file structure differ from your training data. Read `node_modules/next/dist/docs/` before writing any Next.js-specific code. Heed deprecation notices.
- React 19, TypeScript, Tailwind CSS 4, App Router
- **Drizzle ORM** + PostgreSQL via Neon serverless HTTP driver (`@neondatabase/serverless`)
- **next-intl** for i18n (EN/ZH, locale-parameterised routes at `/en/` and `/zh/`)
- **SWR** for client-side data fetching
- MailerSend (email OTP), Stripe (event payments), Web Push (notifications), YouVersion API (Bible scripture), Google Sheets API (live event sales)
- Linting: **oxlint / oxfmt** (Rust-based — NOT ESLint/Prettier)
- Package manager: **pnpm**

---

## Dev Commands

```bash
pnpm dev             # Start dev server (Turbopack)
pnpm build           # Production build
pnpm lint            # oxlint
pnpm fmt             # oxfmt (format in place)
pnpm fmt:check       # Check formatting (CI)
pnpm db:migrate      # Run Drizzle migrations against DB
pnpm db:generate     # Generate new migration from schema changes
pnpm db:reset-local  # Drop → recreate → migrate → seed local DB
pnpm content:new     # Scaffold a new markdown task file with a fresh immutable ULID
pnpm content:check   # Verify ULID content IDs are intact (run in CI)
pnpm content:import  # Import content verbatim from docx files (see below)
```

> Content authoring workflow: see `data/program/README.md`.

### Importing block content from docx

**Never write or paraphrase program content by hand.** All devotional and emotional content comes from Word documents authored by the content team. Use `pnpm content:import` to copy it verbatim into the markdown files:

```bash
pnpm content:import \
  --mental-en  path/to/holy-spirit-en.docx \
  --mental-zh  path/to/holy-spirit-zh.docx \
  --emotional-en path/to/emotional-en.docx \
  --emotional-zh path/to/emotional-zh.docx \
  --block 4
```

Each flag is optional — supply only the files you have. Run with `--dry-run` first to preview. The script:

- Parses section labels from the docx as structural markers (`TODAY'S FOCUS`, `READING NOTES`, etc.)
- Copies all body text verbatim — no edits, no summarising
- Preserves frontmatter (`id:` and all other fields) in existing files
- Maps Chinese ZH section labels to the correct renderer headings (`核心思想`, `今日反思`, etc.)

The matching files must already exist in `data/program/block-{N}/` (created earlier by `pnpm content:new`). The script finds them by `block`, `day`, `category`, and `type: devotional`.

---

## Project Structure

```
app/
  [locale]/           # All locale-aware routes (en | zh)
    landing/          # Public marketing page
    login/            # Email OTP login (→ /login/verify)
    signup/           # Email OTP signup (→ /signup/verify)
    onboarding/       # First-run setup flow
    (member)/         # Protected routes (auth required)
      page.tsx        # Dashboard / home
      progress/       # Daily tasks carousel
      community/      # Activity feed, friends
      profile/        # Profile + settings
      admin/          # Admin panel (role: admin only)
  live/               # Rhythm Live event page (no locale, no auth)
  api/                # All REST API routes
  components/         # Shared UI primitives (PrimaryButton, FieldInput, TogglePill)

src/
  db/
    schema.ts         # Drizzle schema — single source of truth for all tables
    index.ts          # DB client (Neon serverless)
  features/           # Business logic organised by domain
    auth/             # OTP flow, sessions, rate limiting, crypto
    progress/         # ProgressContext, task completions, streak queries
    content/          # Markdown content registry + Zod schema for task frontmatter
    community/        # Friends, activity feed, likes, caching
    notifications/    # Push subscriptions, daily reminders
    badges/           # Achievement definitions and earning logic
    bible/            # YouVersion API proxy
    live/             # Stripe checkout + Google Sheets sales tracking
    dashboard/        # Stats and home-screen queries
    admin/            # Admin-only queries
  i18n/               # next-intl config (routing, locale detection)
  env.ts              # Zod-validated env vars — always import from here

data/
  program/            # Daily program content as markdown files
    block-{N}/day-{N}/*.md   # One file = one task

messages/             # i18n JSON translation strings (en.json, zh.json)
DESIGN.md             # Visual design system spec
```

---

## Key Patterns

**Feature-based organisation** — all business logic lives in `src/features/<domain>/`. API routes in `app/api/` are thin: they validate input, call into features, and return responses. Never put DB queries directly in route handlers.

**Content-as-markdown** — the daily program lives in `data/program/` as `.md` files with Zod-validated frontmatter, loaded at runtime by the content registry (`src/features/content/`). No program content is stored in the DB. Task IDs (`t_` + 26-char ULID) are immutable — see _Critical Constraints_ below.

**Cross-chapter scripture refs** — YouVersion rejects a range over two chapters (`2 Corinthians 1:12-2:4`). `referenceToUsfm` (`src/features/bible/index.ts`) splits it into one request per chapter, but only if the starting chapter's last verse is in `CHAPTER_LAST_VERSE`. When new content has a cross-chapter `scriptureRef`, add that entry (and the book in `BOOK_TO_USFM`). See `data/program/README.md`.

**Passwordless OTP auth** — no passwords. Flow: user enters email → 6-digit OTP sent via MailerSend → user verifies → session cookie set. Sessions stored as hashed tokens in the `sessions` table; the `pendingAuth` table holds pre-verification OTPs. Session user is cached per-request via React cache. Rate limiting is custom via the `rateLimitAttempts` table.

**i18n routing** — all member pages live under `app/[locale]/(member)/`. Use the i18n-aware `Link` from `src/i18n/navigation.ts`, not Next.js's built-in `Link`. UI strings come from `messages/en.json` / `messages/zh.json` via next-intl.

**Environment variables** — always import from `src/env.ts` (Zod-validated at startup). Never read `process.env` directly elsewhere.

**DB client** — import from `src/db/index.ts`. Uses Neon's HTTP driver — no raw TCP `pg` connection pooling. All tables are in the `nhp` Postgres schema, not `public`.

**Optimistic updates** — the progress page uses optimistic UI via `ProgressContext` (`src/features/progress/progress-context.tsx`) with rollback on API error. Preserve the `markComplete` / `markIncomplete` pattern when modifying this area.

**Shared mood and exercise logs** — a member logs mood and exercise once a day, whatever blocks they run. `src/features/tasks/shared-logs.ts` copies a saved mood or exercise log to the other active blocks (a log for a block's current day goes to every other block's current day; a backfilled day goes to the same calendar date). Copies carry `data.syncedFromPlanId`; feed queries and the Home mood and exercise charts skip them so each log counts once. Home counts a copy only when its original is not among the loaded rows, once for each date and type, so a log survives when the original's block finishes. `deleteOwnedPlan` and `leaveGroupPlan` call `keepSharedLogsOfPlan` before deleting rows, which turns one copy of each log into an original. A block past its 25 days neither sends nor receives copies, because its current day stays Day 25 and a copy would overwrite that day's real log. A member who joins a running block gets mood and exercise for its earlier days through `copyPastLogsIntoPlan`: it reads their other blocks, including finished ones, by calendar date, never overwrites a log, and keeps the original date, so these copies count in the block's final streak. When an owner adds a friend, the copy uses the owner's timezone, because the app does not save one for each member. `copyPastLogsIntoPlan` skips Day 25 of a block past its 25 days, because that row can hold a log from a later date. Its copies carry `data.copiedOnJoin`, and `CopiedLogsNotice` shows on the plan day screen while the block has one, until the member closes it on that device. Do not use `planMembers.joinedAt` for this: reopening an invite and adding back a removed member change it. Do not write mood or exercise completions without going through `completeTask` / `uncompleteTask`.

**Block names and release** — member-facing block names live in `src/lib/block-names.ts` (EN and ZH). Add the name there when you add a block. The Chinese label for a block is 第一卷, 第二卷 and so on (`getBlockPrefix`). Some older strings in `messages/zh.json` still say 计划. A block opens for members when its content files exist in `data/program/`. Only block 1 has a launch date in `BLOCK_LAUNCH` (`src/lib/program-gate.ts`), so a new block needs no date and stays hidden until its content is in. A member picks any block after Ephesians (block 1).

**Legacy plans** — `pnpm plans:migrate-legacy` (`scripts/migrate-legacy-plans.ts`) gives older members plan records for work done before plans existed. It makes a plan with invite code `legacy-<userId>-<block>` for each block they did, links their old task completions to it, and saves finished dates. It writes only to `nhp` tables and deletes nothing. It is safe to run again. Run it after `pnpm db:migrate`. **Already run on production on 8 Nov 2026 at 4:28am (Malaysia time)**: 1129 members done, 0 failed, 81052 completions linked. Run it on production again only if completions with an empty `plan_id` appear. Do not remove the `legacy-` code lookup while the script can still run.

**Home reads all active blocks together** — there is no block picker. `getHomeDashboard` (`src/features/dashboard/`) builds the triangle, streak, mood chart, exercise chart and month calendar. The mood chart, exercise chart and calendar show the current calendar month (Monday to Sunday grid) and also read finished blocks, so a finished block keeps its days; the triangle and reminders use active blocks only. Home shows stats only; a task list on Home was considered and dropped. The daily reminder job (`src/features/notifications/daily-reminder.ts`) also reads all active blocks and sends one reminder when any block has tasks left today. A block past its 25 days does not count. The old `users.dashboard_plan_id` column is gone from the schema (migration `0006`).

**Overlays (modals, sheets, full-screen pages)** — always use `app/components/overlay.tsx`. It gives every overlay the same backdrop, enter motion and exit motion. Keep it mounted and flip `open`; never write `{open && <div className="fixed inset-0 …">}`. Variants: `center`, `sheet`, `fullscreen`, `panel`. Motion comes from the tokens in `app/globals.css` (`--duration-*`, `--ease-*`).

**Touch targets and press feedback** — every tappable control needs a touch area of at least 44px and press feedback. Add `press` (or `press-soft` for wide cards) for the press effect. Add `tap-target` to any button or link smaller than 44px. It grows the touch area without changing how the control looks. Do not add it to full-width list rows, calendar cells or links inside a sentence.

**Invite links and login** — an invite sends a signed-out visitor to `/login?next=/join/<code>`. Login, signup, verify and onboarding keep `next`. `safeReturnPath` (`src/lib/return-path.ts`) accepts invite pages only, so `next` cannot send a member to another site. Onboarding returns to the invite from the `completeOnboarding` server action, because `OnboardingGate` is in a layout and cannot read the URL.

**Maintenance window** — `MAINTENANCE_MODE=1` makes `proxy.ts` answer pages, server actions, API routes and cron jobs with a 503 notice in both languages (`src/lib/maintenance.ts`). Rhythm Live pages stay open. A Vercel variable takes effect only after a redeploy. `?maintenance_bypass=<MAINTENANCE_BYPASS_SECRET>` lets you test behind the notice.

**Rhythm Live event launches** — when creating or updating a Rhythm Live event in `app/live/`, ask the user whether the member-dashboard event banner should be added or updated too. The banner lives at `app/[locale]/(member)/dashboard/live-banner.tsx`, is rendered by `dashboard-client.tsx`, and needs the current event date, time, ticket URL, artwork, and EN/ZH strings.

---

## Database Tables

Key tables in `src/db/schema.ts`:

| Table                               | Purpose                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `users`                             | id, email, role (user/admin/superuser), status (guest/active/inactive), displayName, searchHandle, privacyPublic, notificationPrefs (JSON) |
| `sessions`                          | hashed token, userId, expiresAt (30-day sliding renewal)                                                                                   |
| `pendingAuth`                       | pre-verification OTP records                                                                                                               |
| `rateLimitAttempts`                 | brute-force protection (5 req / 5 min per action + identifier)                                                                             |
| `taskCompletions`                   | userId + taskId (ULID format `t_…`) + completedAt + data (JSON)                                                                            |
| `memberBlockCompletions`            | block-level milestone records per user                                                                                                     |
| `friendRequests`                    | social graph edges (pending / accepted / rejected)                                                                                         |
| `pushSubscriptions`                 | per-device Web Push endpoints                                                                                                              |
| `likes`                             | userId + completionId                                                                                                                      |
| `notificationLog`                   | audit trail for all push notifications sent                                                                                                |
| `badgeDefinitions` / `memberBadges` | achievement system                                                                                                                         |

---

## Routes

```
/[locale]/landing              Public marketing
/[locale]/login                OTP login
/[locale]/signup               OTP signup
/[locale]/onboarding           First-run setup
/[locale]/                     Dashboard (member home)
/[locale]/progress             Daily tasks carousel
/[locale]/community            Activity feed + friends
/[locale]/community/[handle]   Public user profile
/[locale]/profile              Own profile
/[locale]/profile/settings     Avatar, name, privacy, notification prefs
/[locale]/admin                Admin panel (role: admin only)
/live                          Rhythm Live event (no auth, no locale)
```

---

## Test Documentation

- The current test catalog and setup guide are in [`tests/e2e/README.md`](tests/e2e/README.md). Read it before changing browser tests or their setup.
- When adding, changing, removing, or renaming tests, update that README in the same change. Keep the test catalog, count, device and language coverage, commands, environment requirements, output paths, and known limits current.
- When app behavior changes, check the catalog for missing coverage. Add relevant tests within the task scope, or record the gap in the README's **Limits and pending checks** section. Keep planned tests separate from implemented tests.
- Run `pnpm test:e2e --list` after changing tests or configured projects. Record actual validation results and blockers. Never describe tests as passing without running them.
- Keep real credentials, private data, and generated test output out of test documentation. Database migrations still require the user's approval.

---

## Design Board

A dev-only canvas at `/en/dev/board` shows every screen and popup as a live frame and can write text, class and colour edits into the code. Its "Local DB" mode shows real rows, but only from a local database (`DATABASE_PROVIDER=local`). When you add, rename or remove a page or popup, update `src/dev-board/registry.ts` (and `fixtures.ts` / `frames.tsx` for sample-data frames). See `src/dev-board/README.md`.

---

## Design System

See `DESIGN.md` — the full visual spec lives there (colors, typography, spacing, shadows, component specs). Always read DESIGN.md before touching UI. Do not duplicate it here.

---

## Critical Constraints

- **ULID content IDs are immutable** — never edit the `id:` field in any `data/program/**/*.md` file after it has been merged. `taskCompletions.task_id` references these. CI (`pnpm content:check`) will block any PR that mutates an existing id. Always use `pnpm content:new` to create files.
- **No passwords** — auth is OTP-only. Do not add password fields to users or auth flows.
- **Neon serverless driver** — use `@neondatabase/serverless`, never a native TCP `pg` pool in serverless functions.
- **`nhp` Postgres schema** — all tables live in schema `nhp`, not `public`. Drizzle handles this; don't write raw SQL that assumes `public`.
- **Oxlint / Oxfmt only** — not ESLint/Prettier. Run `pnpm lint` and `pnpm fmt:check` before committing.
- **Shared database, `nhp` only** — the live database is shared with another app (`giving-platform`). Touch only schema `nhp`. Never touch its other schemas or `public`. The Drizzle migration log for this app is `drizzle.__drizzle_migrations` (set in `drizzle.config.ts`). The other app keeps its own log, so migration numbers like `0004` do not clash. Do not change that setting without moving the rows.
- **Migrations on live need the user's yes** — to check what has run, read `drizzle.__drizzle_migrations` and compare it with `drizzle/migrations/`. Order for a release: check, migrate, then deploy. Say which database a command hits before you run it.
- **Bilingual** — every UI surface must work in both English and Simplified Chinese. Test locale switching when changing UI.
