# Demo Checklist

Use this flow for reviewer walkthrough or screen recording.

## 1) Session and isolation
- Open app in one browser profile and create a task.
- Open app in a different profile/incognito and confirm data is isolated.

## 2) Core board features
- Create tasks across different priorities and due dates.
- Edit a task and confirm persisted updates after refresh.
- Drag a task across all required columns:
  - To Do -> In Progress -> In Review -> Done

## 3) Team members + assignees
- Add 2+ team members in sidebar.
- Edit task and assign multiple members.
- Confirm assignee avatars appear on task cards.

## 4) Labels
- Add custom labels in sidebar.
- Assign multiple labels to a task.
- Confirm labels display on task cards.

## 5) Filters and search
- Search by task title.
- Filter by priority.
- Filter by assignee.
- Filter by label.
- Combine filters and verify column empty states update to "No matching tasks".

## 6) Reliability states
- Observe loading skeletons on first load.
- Validate empty states when no tasks exist.
- Trigger and observe toast feedback for actions.
