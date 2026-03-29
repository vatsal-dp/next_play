'use client';

import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { useMemo, useState } from 'react';
import { TaskEditorModal } from '@/components/tasks/task-editor-modal';
import { useBoardTasks } from '@/hooks/use-board-tasks';
import { BOARD_COLUMNS } from '@/lib/board/config';
import { useAuth } from '@/providers/auth-provider';
import type { TaskFormValues, TaskRecord, TaskStatus } from '@/types/board';

function SummaryPanel({
  total,
  inProgress,
  completed,
}: {
  total: number;
  inProgress: number;
  completed: number;
}) {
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

function DraggableTaskCard({ task, onEdit }: { task: TaskRecord; onEdit: (task: TaskRecord) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: {
      type: 'task',
      taskId: task.id,
      status: task.status,
    },
  });

  return (
    <article
      ref={setNodeRef}
      className="task-card"
      style={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.5 : 1,
      }}
    >
      <div className="task-top-row">
        <p className="task-title">{task.title}</p>
        <button type="button" className="drag-handle" aria-label="Drag task" {...listeners} {...attributes}>
          Drag
        </button>
      </div>

      {task.description ? <p className="task-description">{task.description}</p> : null}

      <div className="task-meta">
        <span className={`priority-chip ${task.priority}`}>{task.priority}</span>
        {task.due_date ? (
          <time dateTime={task.due_date}>Due {new Date(task.due_date).toLocaleDateString()}</time>
        ) : (
          <span>No due date</span>
        )}
      </div>

      <div className="task-actions">
        <button type="button" className="text-btn" onClick={() => onEdit(task)}>
          Edit
        </button>
      </div>
    </article>
  );
}

function ColumnLane({
  status,
  title,
  tone,
  tasks,
  loading,
  error,
  onRetry,
  onEditTask,
}: {
  status: TaskStatus;
  title: string;
  tone: string;
  tasks: TaskRecord[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onEditTask: (task: TaskRecord) => void;
}) {
  const droppableId = `column:${status}`;
  const { isOver, setNodeRef } = useDroppable({
    id: droppableId,
    data: {
      status,
    },
  });

  return (
    <article
      ref={setNodeRef}
      className="column-card"
      data-tone={tone}
      data-over={isOver ? 'true' : 'false'}
      aria-label={`${title} column`}
    >
      <div className="column-head">
        <h3>{title}</h3>
        <span className="pill">{tasks.length}</span>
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
          <button type="button" className="btn ghost retry" onClick={onRetry}>
            Retry
          </button>
        </div>
      ) : null}

      {!loading && !error && tasks.length === 0 ? (
        <div className="empty-dropzone" role="status">
          <p>No tasks yet</p>
          <small>Cards will appear here after creation.</small>
        </div>
      ) : null}

      {!loading && !error && tasks.length > 0 ? (
        <div className="column-stack">
          {tasks.map((task) => (
            <DraggableTaskCard key={task.id} task={task} onEdit={onEditTask} />
          ))}
        </div>
      ) : null}
    </article>
  );
}

export function BoardView() {
  const { supabase, user } = useAuth();
  const { groupedTasks, loading, error, refetch, tasks, createTask, updateTask, moveTaskToStatus } =
    useBoardTasks({
      supabase,
      userId: user?.id ?? null,
    });
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [dragError, setDragError] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const inProgressCount = groupedTasks.in_progress?.length ?? 0;
  const completedCount = groupedTasks.done?.length ?? 0;

  const taskIdToStatusMap = useMemo(() => {
    const map = new Map<string, TaskStatus>();
    tasks.forEach((task) => map.set(task.id, task.status));
    return map;
  }, [tasks]);

  const handleCreate = async (values: TaskFormValues) => createTask(values);

  const handleEdit = async (values: TaskFormValues) => {
    if (!editingTask) {
      return 'Task was not selected.';
    }

    return updateTask(editingTask.id, values);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) {
      return;
    }

    const activeTaskId = String(active.id);
    const overId = String(over.id);
    const currentStatus = taskIdToStatusMap.get(activeTaskId);

    if (!currentStatus) {
      return;
    }

    let nextStatus: TaskStatus | null = null;

    if (overId.startsWith('column:')) {
      nextStatus = overId.replace('column:', '') as TaskStatus;
    } else {
      nextStatus = taskIdToStatusMap.get(overId) ?? null;
    }

    if (!nextStatus || nextStatus === currentStatus) {
      return;
    }

    setDragError(null);
    const moveError = await moveTaskToStatus(activeTaskId, nextStatus);
    if (moveError) {
      setDragError(moveError);
    }
  };

  return (
    <>
      {dragError ? <p className="floating-error">{dragError}</p> : null}

      <main className="board-layout">
        <SummaryPanel total={tasks.length} inProgress={inProgressCount} completed={completedCount} />

        <DndContext sensors={sensors} onDragEnd={(event) => void handleDragEnd(event)}>
          <section className="kanban-grid" aria-label="Kanban board">
            {BOARD_COLUMNS.map((column) => (
              <ColumnLane
                key={column.id}
                status={column.id}
                title={column.title}
                tone={column.tone}
                tasks={groupedTasks[column.id] ?? []}
                loading={loading}
                error={error}
                onRetry={() => void refetch()}
                onEditTask={setEditingTask}
              />
            ))}
          </section>
        </DndContext>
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
