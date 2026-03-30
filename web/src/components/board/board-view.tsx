'use client';

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { useEffect, useMemo, useState, type ButtonHTMLAttributes, type FormEvent } from 'react';
import { TaskEditorModal } from '@/components/tasks/task-editor-modal';
import { useBoardTasks } from '@/hooks/use-board-tasks';
import { useLabels } from '@/hooks/use-labels';
import { useTeamMembers } from '@/hooks/use-team-members';
import { BOARD_COLUMNS } from '@/lib/board/config';
import { useAuth } from '@/providers/auth-provider';
import type { LabelTag, TaskFormValues, TaskRecord, TaskStatus, TeamMember } from '@/types/board';

type Toast = {
  id: number;
  kind: 'success' | 'error';
  message: string;
};

const EMPTY_STATE_TITLE_BY_STATUS: Record<TaskStatus, string> = {
  todo: 'No tasks yet',
  in_progress: 'No tasks in progress',
  in_review: 'No tasks in review',
  done: 'No completed tasks',
};

const EMPTY_STATE_HELPER_BY_STATUS: Record<TaskStatus, string> = {
  todo: 'Create a new task to start planning your work.',
  in_progress: 'Move tasks here once work starts.',
  in_review: 'Move tasks here when work is ready for review.',
  done: 'Move tasks here after work has been completed.',
};

function SummaryPanel({
  total,
  inProgress,
  completed,
  members,
  labels,
  teamLoading,
  teamError,
  labelsLoading,
  labelsError,
  onCreateMember,
  onCreateLabel,
  onNotify,
}: {
  total: number;
  inProgress: number;
  completed: number;
  members: TeamMember[];
  labels: LabelTag[];
  teamLoading: boolean;
  teamError: string | null;
  labelsLoading: boolean;
  labelsError: string | null;
  onCreateMember: (name: string, color: string) => Promise<string | null>;
  onCreateLabel: (name: string, color: string) => Promise<string | null>;
  onNotify: (kind: Toast['kind'], message: string) => void;
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#4f9cf9');
  const [labelName, setLabelName] = useState('');
  const [labelColor, setLabelColor] = useState('#94a3b8');
  const [memberError, setMemberError] = useState<string | null>(null);
  const [labelError, setLabelError] = useState<string | null>(null);
  const [memberSubmitting, setMemberSubmitting] = useState(false);
  const [labelSubmitting, setLabelSubmitting] = useState(false);

  const handleMemberSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setMemberError('Member name is required.');
      return;
    }

    setMemberSubmitting(true);
    const createError = await onCreateMember(name, color);
    if (createError) {
      setMemberError(createError);
      setMemberSubmitting(false);
      return;
    }

    setName('');
    setMemberError(null);
    setMemberSubmitting(false);
    onNotify('success', 'Team member added.');
  };

  const handleLabelSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!labelName.trim()) {
      setLabelError('Label name is required.');
      return;
    }

    setLabelSubmitting(true);
    const createError = await onCreateLabel(labelName, labelColor);
    if (createError) {
      setLabelError(createError);
      setLabelSubmitting(false);
      return;
    }

    setLabelName('');
    setLabelError(null);
    setLabelSubmitting(false);
    onNotify('success', 'Label added.');
  };

  return (
    <aside className="summary-panel" aria-label="Board summary" id="board-summary-rail">
      <section className="rail-card">
        <div className="rail-head">
          <h2>Overview</h2>
          <span className="pill neutral">Live</span>
        </div>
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
        <p className="sidebar-note">Live user-scoped data from Supabase for your guest workspace.</p>
      </section>

      <section className="rail-card team-panel">
        <div className="rail-head">
          <h3>Team members</h3>
          <span className="pill neutral">{members.length}</span>
        </div>
        {teamError ? <p className="team-error">{teamError}</p> : null}
        {teamLoading ? <p className="team-hint">Loading team...</p> : null}
        {!teamLoading && members.length === 0 ? <p className="team-hint">No members yet.</p> : null}
        {members.length > 0 ? (
          <div className="member-list">
            {members.map((member) => (
              <span key={member.id} className="member-pill">
                <span className="mini-avatar" style={{ backgroundColor: member.avatar_color }} />
                {member.name}
              </span>
            ))}
          </div>
        ) : null}

        <form className="member-form" onSubmit={(event) => void handleMemberSubmit(event)}>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Add member"
            maxLength={40}
          />
          <div className="member-form-row">
            <input type="color" value={color} onChange={(event) => setColor(event.target.value)} />
            <button type="submit" className="btn ghost" disabled={memberSubmitting}>
              {memberSubmitting ? 'Adding...' : 'Add'}
            </button>
          </div>
        </form>
        {memberError ? <p className="team-error">{memberError}</p> : null}
      </section>

      <section className="rail-card team-panel">
        <div className="rail-head">
          <h3>Labels</h3>
          <span className="pill neutral">{labels.length}</span>
        </div>
        {labelsError ? <p className="team-error">{labelsError}</p> : null}
        {labelsLoading ? <p className="team-hint">Loading labels...</p> : null}
        {!labelsLoading && labels.length === 0 ? <p className="team-hint">No labels yet.</p> : null}
        {labels.length > 0 ? (
          <div className="member-list">
            {labels.map((label) => (
              <span key={label.id} className="label-pill" style={{ borderColor: `${label.color}66` }}>
                <span className="mini-avatar" style={{ backgroundColor: label.color }} />
                {label.name}
              </span>
            ))}
          </div>
        ) : null}

        <form className="member-form" onSubmit={(event) => void handleLabelSubmit(event)}>
          <input
            value={labelName}
            onChange={(event) => setLabelName(event.target.value)}
            placeholder="Add label"
            maxLength={30}
          />
          <div className="member-form-row">
            <input type="color" value={labelColor} onChange={(event) => setLabelColor(event.target.value)} />
            <button type="submit" className="btn ghost" disabled={labelSubmitting}>
              {labelSubmitting ? 'Adding...' : 'Add'}
            </button>
          </div>
        </form>
        {labelError ? <p className="team-error">{labelError}</p> : null}
      </section>
    </aside>
  );
}

function FiltersBar({
  searchQuery,
  onSearchChange,
  priority,
  onPriorityChange,
  assigneeId,
  onAssigneeChange,
  labelId,
  onLabelChange,
  members,
  labels,
}: {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  priority: string;
  onPriorityChange: (value: string) => void;
  assigneeId: string;
  onAssigneeChange: (value: string) => void;
  labelId: string;
  onLabelChange: (value: string) => void;
  members: TeamMember[];
  labels: LabelTag[];
}) {
  return (
    <section className="filters-bar" aria-label="Task filters">
      <input
        className="search-input"
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search tasks by title..."
        aria-label="Search tasks"
      />

      <select
        value={priority}
        onChange={(event) => onPriorityChange(event.target.value)}
        aria-label="Priority filter"
      >
        <option value="all">All priorities</option>
        <option value="low">Low</option>
        <option value="normal">Normal</option>
        <option value="high">High</option>
      </select>

      <select
        value={assigneeId}
        onChange={(event) => onAssigneeChange(event.target.value)}
        aria-label="Assignee filter"
      >
        <option value="all">All assignees</option>
        {members.map((member) => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </select>

      <select
        value={labelId}
        onChange={(event) => onLabelChange(event.target.value)}
        aria-label="Label filter"
      >
        <option value="all">All labels</option>
        {labels.map((label) => (
          <option key={label.id} value={label.id}>
            {label.name}
          </option>
        ))}
      </select>

      <button
        type="button"
        className="btn ghost reset-btn"
        onClick={() => {
          onSearchChange('');
          onPriorityChange('all');
          onAssigneeChange('all');
          onLabelChange('all');
        }}
      >
        Reset
      </button>
    </section>
  );
}

function DraggableTaskCard({
  task,
  assignees,
  labels,
  onEdit,
}: {
  task: TaskRecord;
  assignees: TeamMember[];
  labels: LabelTag[];
  onEdit: (task: TaskRecord) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: {
      type: 'task',
      taskId: task.id,
      status: task.status,
    },
  });

  const dragHandleProps: ButtonHTMLAttributes<HTMLButtonElement> = {
    ...listeners,
    ...attributes,
  };

  return (
    <article
      ref={setNodeRef}
      className="task-card"
      data-priority={task.priority}
      data-testid="task-card"
      style={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.35 : 1,
        zIndex: isDragging ? 2 : 'auto',
        position: 'relative',
      }}
    >
      <div className="task-top-row">
        <p className="task-title">{task.title}</p>
        <button type="button" className="drag-handle" aria-label="Drag task" {...dragHandleProps}>
          <span className="drag-grip" aria-hidden="true" />
        </button>
      </div>

      {task.description ? <p className="task-description">{task.description}</p> : null}

      {assignees.length > 0 ? (
        <div className="assignee-strip">
          {assignees.map((member) => (
            <span
              key={member.id}
              className="avatar-dot"
              style={{ backgroundColor: member.avatar_color }}
              title={member.name}
            >
              {member.name.slice(0, 1).toUpperCase()}
            </span>
          ))}
        </div>
      ) : null}

      {labels.length > 0 ? (
        <div className="label-strip">
          {labels.map((label) => (
            <span key={label.id} className="task-label" style={{ borderColor: `${label.color}66` }}>
              <span className="mini-avatar" style={{ backgroundColor: label.color }} />
              {label.name}
            </span>
          ))}
        </div>
      ) : null}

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

function DragPreviewTaskCard({
  task,
  assignees,
  labels,
}: {
  task: TaskRecord;
  assignees: TeamMember[];
  labels: LabelTag[];
}) {
  return (
    <article className="task-card drag-overlay" data-priority={task.priority} data-testid="task-card-overlay">
      <div className="task-top-row">
        <p className="task-title">{task.title}</p>
        <button type="button" className="drag-handle" aria-hidden="true" tabIndex={-1}>
          <span className="drag-grip" aria-hidden="true" />
        </button>
      </div>

      {task.description ? <p className="task-description">{task.description}</p> : null}

      {assignees.length > 0 ? (
        <div className="assignee-strip">
          {assignees.map((member) => (
            <span
              key={member.id}
              className="avatar-dot"
              style={{ backgroundColor: member.avatar_color }}
              title={member.name}
            >
              {member.name.slice(0, 1).toUpperCase()}
            </span>
          ))}
        </div>
      ) : null}

      {labels.length > 0 ? (
        <div className="label-strip">
          {labels.map((label) => (
            <span key={label.id} className="task-label" style={{ borderColor: `${label.color}66` }}>
              <span className="mini-avatar" style={{ backgroundColor: label.color }} />
              {label.name}
            </span>
          ))}
        </div>
      ) : null}

      <div className="task-meta">
        <span className={`priority-chip ${task.priority}`}>{task.priority}</span>
        {task.due_date ? (
          <time dateTime={task.due_date}>Due {new Date(task.due_date).toLocaleDateString()}</time>
        ) : (
          <span>No due date</span>
        )}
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
  getTaskMembers,
  getTaskLabels,
  hasActiveFilters,
}: {
  status: TaskStatus;
  title: string;
  tone: string;
  tasks: TaskRecord[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onEditTask: (task: TaskRecord) => void;
  getTaskMembers: (taskId: string) => TeamMember[];
  getTaskLabels: (taskId: string) => LabelTag[];
  hasActiveFilters: boolean;
}) {
  const droppableId = `column:${status}`;
  const { isOver, setNodeRef } = useDroppable({
    id: droppableId,
    data: {
      status,
    },
  });

  const showLoadingSkeleton = loading && tasks.length === 0;
  const showErrorState = !loading && Boolean(error);
  const showEmptyState = !loading && !error && tasks.length === 0;
  const showTasks = !error && tasks.length > 0;

  return (
    <article
      ref={setNodeRef}
      className="column-card"
      data-testid={`column-${status}`}
      data-tone={tone}
      data-over={isOver ? 'true' : 'false'}
      aria-label={`${title} column`}
    >
      <div className="column-head">
        <h3>{title}</h3>
        <span className="pill">{tasks.length}</span>
      </div>

      <div className="column-body">
        {showLoadingSkeleton ? (
          <div className="column-stack column-skeleton" role="status" aria-live="polite">
            <div className="skeleton-task" />
            <div className="skeleton-task" />
          </div>
        ) : null}

        {showErrorState ? (
          <div className="empty-dropzone error-zone" role="alert">
            <p>Could not load tasks</p>
            <small>{error}</small>
            <button type="button" className="btn ghost retry" onClick={onRetry}>
              Retry
            </button>
          </div>
        ) : null}

        {showEmptyState ? (
          <div className="empty-dropzone" role="status">
            <p>{hasActiveFilters ? 'No matching tasks' : EMPTY_STATE_TITLE_BY_STATUS[status]}</p>
            <small>
              {hasActiveFilters
                ? 'Try adjusting your filters to broaden results.'
                : EMPTY_STATE_HELPER_BY_STATUS[status]}
            </small>
          </div>
        ) : null}

        {showTasks ? (
          <div className="column-stack column-task-list" data-testid={`column-scroll-${status}`}>
            {tasks.map((task) => (
              <DraggableTaskCard
                key={task.id}
                task={task}
                assignees={getTaskMembers(task.id)}
                labels={getTaskLabels(task.id)}
                onEdit={onEditTask}
              />
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function BoardView() {
  const { supabase, user } = useAuth();
  const { loading, error, refetch, tasks, createTask, updateTask, moveTaskToStatus } = useBoardTasks({
    supabase,
    userId: user?.id ?? null,
  });
  const {
    members,
    assignmentMap,
    loading: teamLoading,
    error: teamError,
    createMember,
    setTaskAssignees,
    getTaskMembers,
  } = useTeamMembers({
    supabase,
    userId: user?.id ?? null,
  });
  const {
    labels,
    taskLabelMap,
    loading: labelsLoading,
    error: labelsError,
    createLabel,
    setTaskLabels,
    getTaskLabels,
  } = useLabels({
    supabase,
    userId: user?.id ?? null,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [labelFilter, setLabelFilter] = useState('all');
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [isCompactViewport, setIsCompactViewport] = useState(false);
  const [isRailOpen, setIsRailOpen] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  useEffect(() => {
    const compactQuery = window.matchMedia('(max-width: 1100px)');
    const syncViewport = () => {
      setIsCompactViewport(compactQuery.matches);
    };

    syncViewport();
    compactQuery.addEventListener('change', syncViewport);

    return () => compactQuery.removeEventListener('change', syncViewport);
  }, []);

  const railVisible = !isCompactViewport || isRailOpen;

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesQuery = query.length === 0 || task.title.toLowerCase().includes(query);
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
      const taskAssignees = assignmentMap[task.id] ?? [];
      const matchesAssignee = assigneeFilter === 'all' || taskAssignees.includes(assigneeFilter);
      const taskLabels = taskLabelMap[task.id] ?? [];
      const matchesLabel = labelFilter === 'all' || taskLabels.includes(labelFilter);

      return matchesQuery && matchesPriority && matchesAssignee && matchesLabel;
    });
  }, [searchQuery, tasks, priorityFilter, assignmentMap, assigneeFilter, taskLabelMap, labelFilter]);

  const groupedFilteredTasks = useMemo(() => {
    const grouped: Record<TaskStatus, TaskRecord[]> = {
      todo: [],
      in_progress: [],
      in_review: [],
      done: [],
    };

    filteredTasks.forEach((task) => grouped[task.status].push(task));
    return grouped;
  }, [filteredTasks]);

  const inProgressCount = groupedFilteredTasks.in_progress.length;
  const completedCount = groupedFilteredTasks.done.length;
  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    priorityFilter !== 'all' ||
    assigneeFilter !== 'all' ||
    labelFilter !== 'all';

  const activeTask = useMemo(() => {
    if (!activeTaskId) {
      return null;
    }

    return tasks.find((task) => task.id === activeTaskId) ?? null;
  }, [activeTaskId, tasks]);

  const addToast = (kind: Toast['kind'], message: string) => {
    const toastId = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id: toastId, kind, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== toastId));
    }, 2600);
  };

  const taskIdToStatusMap = useMemo(() => {
    const map = new Map<string, TaskStatus>();
    filteredTasks.forEach((task) => map.set(task.id, task.status));
    return map;
  }, [filteredTasks]);

  const handleCreate = async (values: TaskFormValues) => {
    const createResult = await createTask(values);
    if (createResult.error || !createResult.task) {
      return createResult.error ?? 'Task could not be created.';
    }

    const assignError = await setTaskAssignees(createResult.task.id, values.assigneeIds);
    if (assignError) {
      return assignError;
    }

    const labelError = await setTaskLabels(createResult.task.id, values.labelIds);
    if (!labelError) {
      addToast('success', 'Task created.');
    }

    return labelError;
  };

  const handleEdit = async (values: TaskFormValues) => {
    if (!editingTask) {
      return 'Task was not selected.';
    }

    const updateResult = await updateTask(editingTask.id, values);
    if (updateResult.error) {
      return updateResult.error;
    }

    const assignError = await setTaskAssignees(editingTask.id, values.assigneeIds);
    if (assignError) {
      return assignError;
    }

    const labelError = await setTaskLabels(editingTask.id, values.labelIds);
    if (!labelError) {
      addToast('success', 'Task updated.');
    }

    return labelError;
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    try {
      const { active, over } = event;
      if (!over) {
        return;
      }

      const draggedTaskId = String(active.id);
      const overId = String(over.id);
      const currentStatus = taskIdToStatusMap.get(draggedTaskId);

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

      const moveError = await moveTaskToStatus(draggedTaskId, nextStatus);
      if (moveError) {
        addToast('error', moveError);
      } else {
        addToast('success', 'Task moved.');
      }
    } finally {
      setActiveTaskId(null);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveTaskId(String(event.active.id));
  };

  const handleDragCancel = () => {
    setActiveTaskId(null);
  };

  return (
    <>
      {toasts.length > 0 ? (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <p key={toast.id} className={`toast-item ${toast.kind}`}>
              {toast.message}
            </p>
          ))}
        </div>
      ) : null}

      <main className="board-shell">
        <section className="board-workspace">
          <section className="board-command-bar" aria-label="Board controls">
            <div className="board-intro">
              <p className="board-intro-kicker">Project workspace</p>
              <h2>Execution Board</h2>
            </div>
            <div className="board-command-actions">
              <button
                type="button"
                className="btn ghost rail-toggle"
                aria-controls="board-summary-rail"
                aria-expanded={railVisible}
                onClick={() => setIsRailOpen((prev) => !prev)}
                data-testid="rail-toggle-button"
              >
                Board details
              </button>
              <button
                type="button"
                className="btn primary"
                data-testid="new-task-button"
                onClick={() => setCreateOpen(true)}
              >
                + New Task
              </button>
            </div>
          </section>

          <FiltersBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            priority={priorityFilter}
            onPriorityChange={setPriorityFilter}
            assigneeId={assigneeFilter}
            onAssigneeChange={setAssigneeFilter}
            labelId={labelFilter}
            onLabelChange={setLabelFilter}
            members={members}
            labels={labels}
          />

          <DndContext
            collisionDetection={pointerWithin}
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragCancel={handleDragCancel}
            onDragEnd={(event) => void handleDragEnd(event)}
          >
            <section className="kanban-grid" aria-label="Kanban board">
              {BOARD_COLUMNS.map((column) => (
                <ColumnLane
                  key={column.id}
                  status={column.id}
                  title={column.title}
                  tone={column.tone}
                  tasks={groupedFilteredTasks[column.id] ?? []}
                  loading={loading}
                  error={error}
                  onRetry={() => void refetch()}
                  onEditTask={setEditingTask}
                  getTaskMembers={getTaskMembers}
                  getTaskLabels={getTaskLabels}
                  hasActiveFilters={hasActiveFilters}
                />
              ))}
            </section>
            <DragOverlay zIndex={1400}>
              {activeTask ? (
                <DragPreviewTaskCard
                  task={activeTask}
                  assignees={getTaskMembers(activeTask.id)}
                  labels={getTaskLabels(activeTask.id)}
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        </section>

        {isCompactViewport && railVisible ? (
          <button
            type="button"
            className="rail-backdrop"
            aria-label="Close board details"
            onClick={() => setIsRailOpen(false)}
          />
        ) : null}

        <div className={`context-rail-shell ${railVisible ? 'open' : 'closed'}`} aria-hidden={!railVisible}>
          <SummaryPanel
            total={filteredTasks.length}
            inProgress={inProgressCount}
            completed={completedCount}
            members={members}
            labels={labels}
            teamLoading={teamLoading}
            teamError={teamError}
            labelsLoading={labelsLoading}
            labelsError={labelsError}
            onCreateMember={createMember}
            onCreateLabel={createLabel}
            onNotify={addToast}
          />
        </div>
      </main>

      <TaskEditorModal
        open={createOpen}
        mode="create"
        task={null}
        members={members}
        labels={labels}
        initialAssigneeIds={[]}
        initialLabelIds={[]}
        onClose={() => setCreateOpen(false)}
        onSave={handleCreate}
      />
      <TaskEditorModal
        open={Boolean(editingTask)}
        mode="edit"
        task={editingTask}
        members={members}
        labels={labels}
        initialAssigneeIds={editingTask ? assignmentMap[editingTask.id] ?? [] : []}
        initialLabelIds={editingTask ? taskLabelMap[editingTask.id] ?? [] : []}
        onClose={() => setEditingTask(null)}
        onSave={handleEdit}
      />
    </>
  );
}
