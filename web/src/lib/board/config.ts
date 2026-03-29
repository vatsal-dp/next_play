import type { TaskStatus } from '@/types/board';

export type ColumnConfig = {
  id: TaskStatus;
  title: string;
  tone: 'slate' | 'amber' | 'mint' | 'blue';
};

export const BOARD_COLUMNS: ColumnConfig[] = [
  { id: 'todo', title: 'To Do', tone: 'slate' },
  { id: 'in_progress', title: 'In Progress', tone: 'amber' },
  { id: 'in_review', title: 'In Review', tone: 'blue' },
  { id: 'done', title: 'Done', tone: 'mint' },
];
