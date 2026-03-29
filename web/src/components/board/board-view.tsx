'use client';

import { useState } from 'react';
import { BOARD_COLUMNS } from '@/lib/board/config';
import { useAuth } from '@/providers/auth-provider';
import { useBoardTasks } from '@/hooks/use-board-tasks';
import { TaskEditorModal } from '@/components/tasks/task-editor-modal';
import type { TaskFormValues, TaskRecord } from '@/types/board';

function SummaryPanel({ total, inProgress, completed }: { total: number; inProgress: number; completed: number }) {
  return (
    <aside className="sidebar-card" aria-label="Board summary">
      <h2>Overview</h2>
      <ul>
        <li>
          <span>Total tasks</span>
          <strong>{total}</strong>
        </li>
        <li>
          <span>In progress</span>
          <strong>{inProgress}</strong>
        </li>
        <li>
          <span>Completed</span>
          <strong>{completed}</strong>
        </li>
      </ul>
      <p>Loaded from Supabase with user-scoped queries for your guest session.</p>
    </aside>
  );
}

export function BoardView() {
  const { supabase, user } = useAuth();
  const { groupedTasks, loading, error, refetch, tasks, createTask, updateTask } = useBoardTasks({
    supabase,
    userId: user?.id ?? null,
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);

  const inProgressCount = groupedTasks.in_progress?.length ?? 0;
  const completedCount = groupedTasks.done?.length ?? 0;

  const handleCreate = async (values: TaskFormValues) => createTask(values);
  const handleEdit = async (values: TaskFormValues) => {
    if (!editingTask) {
      return 'Task was not selected.';
    }

    return updateTask(editingTask.id, values);
  };

  return (
    <>
      <main className="board-layout">
        <SummaryPanel total={tasks.length} inProgress={inProgressCount} completed={completedCount} />

        <section className="kanban-grid" aria-label="Kanban board">
          {BOARD_COLUMNS.map((column) => {
            const columnTasks = groupedTasks[column.id] ?? [];

            return (
              <article
                key={column.id}
                className="column-card"
                data-tone={column.tone}
                aria-label={`${column.title} column`}
              >
                <div className="column-head">
                  <h3>{column.title}</h3>
                  <span className="pill">{columnTasks.length}</span>
                </div>

                {loading ? (
                  <div className="column-stack" role="status" aria-live="polite">
                    <div className="skeleton-task" />
                    <div className="skeleton-task" />
                  </div>
                ) : null}

                {!loading && error ? (
                  <div className="empty-dropzone error-zone" role="alert">
                    <p>Could not load tasks</p>
                    <small>{error}</small>
                    <button type="button" className="btn ghost retry" onClick={() => void refetch()}>
                      Retry
                    </button>
                  </div>
                ) : null}

                {!loading && !error && columnTasks.length === 0 ? (
                  <div className="empty-dropzone" role="status">
                    <p>No tasks yet</p>
                    <small>Cards will appear here after creation.</small>
                  </div>
                ) : null}

                {!loading && !error && columnTasks.length > 0 ? (
                  <div className="column-stack">
                    {columnTasks.map((task) => (
                      <article key={task.id} className="task-card">
                        <p className="task-title">{task.title}</p>
                        {task.description ? <p className="task-description">{task.description}</p> : null}
                        <div className="task-meta">
                          <span className={`priority-chip ${task.priority}`}>{task.priority}</span>
                          {task.due_date ? (
                            <time dateTime={task.due_date}>
                              Due {new Date(task.due_date).toLocaleDateString()}
                            </time>
                          ) : (
                            <span>No due date</span>
                          )}
                        </div>
                        <div className="task-actions">
                          <button
                            type="button"
                            className="text-btn"
                            onClick={() => {
                              setEditingTask(task);
                            }}
                          >
                            Edit
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
              </article>
            );
          })}
        </section>
      </main>

      <div className="fab-wrap">
        <button type="button" className="btn primary" onClick={() => setCreateOpen(true)}>
          + New Task
        </button>
      </div>

      <TaskEditorModal
        open={createOpen}
        mode="create"
        task={null}
        onClose={() => setCreateOpen(false)}
        onSave={handleCreate}
      />
      <TaskEditorModal
        open={Boolean(editingTask)}
        mode="edit"
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSave={handleEdit}
      />
    </>
  );
}
