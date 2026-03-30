# NextPlay Task Command Board

A polished Kanban-style task board built for the Next Play Games software development assessment.

## Live stack
- Next.js (App Router) + TypeScript
- Supabase (anonymous auth + Postgres + RLS)
- dnd-kit for drag-and-drop interactions

## Core requirements covered
- Guest session auto-bootstrap with Supabase anonymous auth
- User-scoped data with strict `auth.uid()` RLS policies
- Required columns: To Do, In Progress, In Review, Done
- Task create/edit + drag-and-drop status movement
- Supabase persistence for tasks, assignees, labels
- Search and filters (priority, assignee, label)
- Responsive UI + loading/empty/error states

## Advanced features implemented
- Team members CRUD
- Multi-assignee tasks
- Custom labels + task-label mapping
- Filter/search controls
- Board summary metrics

## Local setup
1. Install dependencies:
```bash
npm install
```
2. Configure environment variables in `.env.local`:
```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```
3. Start dev server:
```bash
npm run dev
```
4. Open [http://localhost:3000](http://localhost:3000)

## Quality commands
```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Playwright E2E
1. Ensure Supabase env vars are set in `web/.env.local` (or shell env):
```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```
2. In Supabase dashboard, enable anonymous auth:
   - Authentication -> Providers -> Anonymous Sign-Ins -> Enable
3. Install browser runtime (one-time):
```bash
npx playwright install chromium
```
4. Apply schema from `docs/schema.sql` in Supabase SQL Editor if tables are not present.
5. Run E2E:
```bash
npm run e2e
npm run e2e:smoke
```
`e2e:smoke` runs a fast critical-path subset (`@smoke` tagged tests).  
Each Playwright test now starts from a fresh anonymous guest context for stronger data isolation.

## Database schema and policies
- Full SQL schema: [`docs/schema.sql`](./docs/schema.sql)
- Includes:
  - `tasks`
  - `team_members`
  - `labels`
  - `task_assignees`
  - `task_labels`
  - RLS policies for all tables

## Deployment
- Deployment instructions: [`docs/deployment.md`](./docs/deployment.md)
- Vercel config: [`vercel.json`](./vercel.json)
- Set Vercel root directory to `web`

## Security notes
- Frontend uses **only** Supabase public anon key.
- Supabase service role key is never used client-side.
- RLS enforces per-user read/write isolation.

## Architecture + walkthrough docs
- Architecture notes: [`docs/architecture.md`](./docs/architecture.md)
- Demo checklist: [`docs/demo-checklist.md`](./docs/demo-checklist.md)
- Submission notes: [`docs/submission-notes.md`](./docs/submission-notes.md)

## Tradeoffs and future improvements
- Added test coverage for filter logic, optimistic board actions, and ownership rules.
- Current DnD implementation focuses on cross-column status movement, not fine-grained reordering.
- With more time:
  1. Add activity log timeline and comment threads
  2. Add realtime sync subscriptions for multi-tab updates
  3. Expand integration tests around Supabase mutations and UI workflows
