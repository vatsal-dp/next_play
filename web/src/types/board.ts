export const TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'done'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = 'low' | 'normal' | 'high';

export type TaskRecord = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  position: number;
  created_at: string;
  user_id: string;
};

export type TaskFormValues = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  assigneeIds: string[];
  labelIds: string[];
};

export type TeamMember = {
  id: string;
  user_id: string;
  name: string;
  avatar_color: string;
  created_at: string;
};

export type LabelTag = {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at: string;
};
