# Architecture Notes

## High-level flow
1. Client boots and `AuthProvider` ensures an anonymous Supabase session.
2. Board hooks load user-scoped records from Supabase (`tasks`, `team_members`, `labels`, join tables).
3. UI renders Kanban columns and applies client-side filters.
4. Mutations (create/edit/drag/assign/label) write to Supabase and update local state optimistically where appropriate.

## Key modules
- `src/providers/auth-provider.tsx`
  - Anonymous session bootstrap
  - Auth state subscription
- `src/hooks/use-board-tasks.ts`
  - Task read/mutate operations
  - Optimistic status move
- `src/hooks/use-team-members.ts`
  - Team member CRUD
  - Task assignee join-table sync
- `src/hooks/use-labels.ts`
  - Label CRUD
  - Task label join-table sync
- `src/components/board/board-view.tsx`
  - Main board UI orchestration
  - Drag/drop handling + filters + toasts

## Data model references
See [`schema.sql`](./schema.sql) for authoritative table definitions, constraints, triggers, indexes, and RLS policies.

## Security model
- Every table has RLS enabled.
- Policies enforce `auth.uid() = user_id` for reads/writes.
- Frontend uses only `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Tradeoffs
- Column-level drag-and-drop is prioritized over in-column ordering complexity.
- Assignment/label updates are applied in sequential API calls for clarity and reliability.
