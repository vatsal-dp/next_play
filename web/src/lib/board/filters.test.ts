import { describe, expect, it } from 'vitest';
import { filterTasks } from '@/lib/board/filters';
import type { TaskRecord } from '@/types/board';

const TASKS_FIXTURE: TaskRecord[] = [
  {
    id: 'alpha',
    title: 'Design dashboard cards',
    description: null,
    status: 'todo',
    priority: 'high',
    due_date: null,
    position: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    user_id: 'user-1',
  },
  {
    id: 'beta',
    title: 'Fix drag state',
    description: null,
    status: 'in_progress',
    priority: 'normal',
    due_date: null,
    position: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    user_id: 'user-1',
  },
];

describe('task filtering', () => {
  it('filters by search query and priority', () => {
    const result = filterTasks(
      TASKS_FIXTURE,
      {
        searchQuery: 'design',
        priority: 'high',
        assigneeId: 'all',
        labelId: 'all',
      },
      {},
      {},
    );

    expect(result.map((task) => task.id)).toEqual(['alpha']);
  });

  it('filters by assignee and label mapping', () => {
    const result = filterTasks(
      TASKS_FIXTURE,
      {
        searchQuery: '',
        priority: 'all',
        assigneeId: 'member-2',
        labelId: 'label-bug',
      },
      {
        alpha: ['member-1'],
        beta: ['member-2'],
      },
      {
        alpha: ['label-feature'],
        beta: ['label-bug'],
      },
    );

    expect(result.map((task) => task.id)).toEqual(['beta']);
  });
});
