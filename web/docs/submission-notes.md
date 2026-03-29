# Submission Notes

## Solution overview
This project implements a Kanban task board with guest authentication, user-isolated data, drag-and-drop state transitions, and advanced collaboration metadata (assignees + labels).

## Design decisions
- Chose a light editorial visual style with warm neutrals and high-contrast cards to avoid generic todo styling.
- Kept a clear hierarchy: summary/sidebar, filter controls, and board lanes.
- Added immediate UI feedback via skeletons, toasts, and explicit empty/error states.

## Advanced features implemented
- Team member creation and multi-assignee mapping
- Custom labels and task-label mapping
- Search + filter panel (priority, assignee, label)

## Tradeoffs
- DnD currently optimizes for cross-column movement, not manual in-column ordering.
- Assignment and label writes are done in sequential calls instead of transaction batching.

## With more time
- Add task comments + activity timeline
- Add realtime synchronization across sessions
- Add end-to-end integration tests with mocked Supabase responses
