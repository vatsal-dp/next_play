import type { TaskRecord } from '@/types/board';

export function computeNextPosition(
  tasks: TaskRecord[],
  status: TaskRecord['status'],
  excludeTaskId?: string,
) {
  const matchingTasks = tasks.filter(
    (task) => task.status === status && (!excludeTaskId || task.id !== excludeTaskId),
  );
  if (matchingTasks.length === 0) {
    return 0;
  }

  return Math.max(...matchingTasks.map((task) => task.position)) + 1;
}

export function moveTaskOptimistically(
  tasks: TaskRecord[],
  taskId: string,
  nextStatus: TaskRecord['status'],
) {
  const nextPosition = computeNextPosition(tasks, nextStatus, taskId);
  const nextTasks = tasks.map((task) =>
    task.id === taskId ? { ...task, status: nextStatus, position: nextPosition } : task,
  );

  return {
    nextTasks,
    nextPosition,
  };
}
