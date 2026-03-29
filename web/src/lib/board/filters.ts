import type { TaskRecord } from '@/types/board';

export type BoardFilters = {
  searchQuery: string;
  priority: 'all' | TaskRecord['priority'];
  assigneeId: 'all' | string;
  labelId: 'all' | string;
};

export function filterTasks(
  tasks: TaskRecord[],
  filters: BoardFilters,
  assignmentMap: Record<string, string[]>,
  taskLabelMap: Record<string, string[]>,
) {
  const query = filters.searchQuery.trim().toLowerCase();

  return tasks.filter((task) => {
    const matchesQuery = query.length === 0 || task.title.toLowerCase().includes(query);
    const matchesPriority = filters.priority === 'all' || task.priority === filters.priority;
    const taskAssignees = assignmentMap[task.id] ?? [];
    const matchesAssignee = filters.assigneeId === 'all' || taskAssignees.includes(filters.assigneeId);
    const taskLabels = taskLabelMap[task.id] ?? [];
    const matchesLabel = filters.labelId === 'all' || taskLabels.includes(filters.labelId);

    return matchesQuery && matchesPriority && matchesAssignee && matchesLabel;
  });
}
