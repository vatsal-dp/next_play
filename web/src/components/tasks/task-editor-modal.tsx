'use client';

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { BOARD_COLUMNS } from '@/lib/board/config';
import type { LabelTag, TaskFormValues, TaskPriority, TaskRecord, TeamMember } from '@/types/board';

type TaskEditorModalProps = {
  open: boolean;
  mode: 'create' | 'edit';
  task: TaskRecord | null;
  members: TeamMember[];
  labels: LabelTag[];
  initialAssigneeIds: string[];
  initialLabelIds: string[];
  onClose: () => void;
  onSave: (values: TaskFormValues) => Promise<string | null>;
};

const PRIORITY_OPTIONS: TaskPriority[] = ['low', 'normal', 'high'];

function createInitialValues(task: TaskRecord | null): TaskFormValues {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? 'todo',
    priority: task?.priority ?? 'normal',
    dueDate: task?.due_date ?? '',
    assigneeIds: [],
    labelIds: [],
  };
}

export function TaskEditorModal({
  open,
  mode,
  task,
  members,
  labels,
  initialAssigneeIds,
  initialLabelIds,
  onClose,
  onSave,
}: TaskEditorModalProps) {
  const [values, setValues] = useState<TaskFormValues>(createInitialValues(task));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initialAssigneeKey = initialAssigneeIds.join('|');
  const initialLabelKey = initialLabelIds.join('|');
  const stableInitialAssigneeIds = useMemo(
    () => (initialAssigneeKey.length > 0 ? initialAssigneeKey.split('|') : []),
    [initialAssigneeKey],
  );
  const stableInitialLabelIds = useMemo(
    () => (initialLabelKey.length > 0 ? initialLabelKey.split('|') : []),
    [initialLabelKey],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) {
        return;
      }

      setValues({
        ...createInitialValues(task),
        assigneeIds: stableInitialAssigneeIds,
        labelIds: stableInitialLabelIds,
      });
      setError(null);
      setSubmitting(false);
    });

    return () => {
      cancelled = true;
    };
  }, [open, task, stableInitialAssigneeIds, stableInitialLabelIds]);

  const modalTitle = useMemo(() => (mode === 'create' ? 'Create task' : 'Edit task'), [mode]);

  if (!open) {
    return null;
  }

  const handleFieldChange =
    (key: keyof TaskFormValues) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setValues((previous) => ({ ...previous, [key]: event.target.value }));
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const title = values.title.trim();
    if (!title) {
      setError('Task title is required.');
      return;
    }

    if (title.length < 3) {
      setError('Task title must be at least 3 characters.');
      return;
    }

    if (title.length > 120) {
      setError('Task title must be 120 characters or less.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const saveError = await onSave({ ...values, title });
    if (saveError) {
      setError(saveError);
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    onClose();
  };

  const toggleAssignee = (memberId: string) => {
    setValues((previous) => {
      const currentSet = new Set(previous.assigneeIds);
      if (currentSet.has(memberId)) {
        currentSet.delete(memberId);
      } else {
        currentSet.add(memberId);
      }

      return {
        ...previous,
        assigneeIds: Array.from(currentSet),
      };
    });
  };

  const toggleLabel = (labelId: string) => {
    setValues((previous) => {
      const currentSet = new Set(previous.labelIds);
      if (currentSet.has(labelId)) {
        currentSet.delete(labelId);
      } else {
        currentSet.add(labelId);
      }

      return {
        ...previous,
        labelIds: Array.from(currentSet),
      };
    });
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="task-editor-title">
      <div className="modal-card">
        <div className="modal-head">
          <h2 id="task-editor-title">{modalTitle}</h2>
          <button type="button" className="modal-close" onClick={onClose} disabled={submitting}>
            Close
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <label>
            Title
            <input
              value={values.title}
              onChange={handleFieldChange('title')}
              maxLength={120}
              placeholder="Write task title"
              required
            />
          </label>

          <label>
            Description
            <textarea
              value={values.description}
              onChange={handleFieldChange('description')}
              rows={3}
              placeholder="Optional details"
            />
          </label>

          <div className="modal-grid">
            <label>
              Priority
              <select value={values.priority} onChange={handleFieldChange('priority')}>
                {PRIORITY_OPTIONS.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Due date
              <input type="date" value={values.dueDate} onChange={handleFieldChange('dueDate')} />
            </label>
          </div>

          <label>
            Status
            <select value={values.status} onChange={handleFieldChange('status')}>
              {BOARD_COLUMNS.map((column) => (
                <option key={column.id} value={column.id}>
                  {column.title}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="assignee-fieldset">
            <legend>Assignees</legend>
            {members.length === 0 ? (
              <p className="assignee-empty">No team members yet. Add members from the board sidebar.</p>
            ) : (
              <div className="assignee-list">
                {members.map((member) => {
                  const checked = values.assigneeIds.includes(member.id);
                  return (
                    <label key={member.id} className="assignee-item">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          toggleAssignee(member.id);
                        }}
                      />
                      <span className="mini-avatar" style={{ backgroundColor: member.avatar_color }} />
                      <span>{member.name}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          <fieldset className="assignee-fieldset">
            <legend>Labels</legend>
            {labels.length === 0 ? (
              <p className="assignee-empty">No labels yet. Add labels from the board sidebar.</p>
            ) : (
              <div className="assignee-list">
                {labels.map((label) => {
                  const checked = values.labelIds.includes(label.id);
                  return (
                    <label key={label.id} className="assignee-item">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          toggleLabel(label.id);
                        }}
                      />
                      <span className="mini-avatar" style={{ backgroundColor: label.color }} />
                      <span>{label.name}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          {error ? <p className="modal-error">{error}</p> : null}

          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={submitting}>
              {submitting ? 'Saving...' : mode === 'create' ? 'Create task' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
