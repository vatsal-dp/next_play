import { describe, expect, it } from 'vitest';
import { computeNextPosition, moveTaskOptimistically } from '@/lib/board/actions';
import type { TaskRecord } from '@/types/board';

const TASKS_FIXTURE: TaskRecord[] = [
  {
    id: 'a',
    title: 'Task A',
    description: null,
    status: 'todo',
    priority: 'normal',
    due_date: null,
    position: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    user_id: 'user-1',
  },
  {
    id: 'b',
    title: 'Task B',
    description: null,
    status: 'in_progress',
    priority: 'high',
    due_date: null,
    position: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    user_id: 'user-1',
  },
];

describe('board action helpers', () => {
  it('computes next position at the end of the target column', () => {
    expect(computeNextPosition(TASKS_FIXTURE, 'in_progress')).toBe(1);
    expect(computeNextPosition(TASKS_FIXTURE, 'done')).toBe(0);
  });

  it('moves a task optimistically and updates status/position', () => {
    const { nextTasks, nextPosition } = moveTaskOptimistically(TASKS_FIXTURE, 'a', 'in_progress');
    const movedTask = nextTasks.find((task) => task.id === 'a');

    expect(nextPosition).toBe(1);
    expect(movedTask?.status).toBe('in_progress');
    expect(movedTask?.position).toBe(1);
  });
});
