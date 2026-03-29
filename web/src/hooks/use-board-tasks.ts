'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { BOARD_COLUMNS } from '@/lib/board/config';
import type { TaskFormValues, TaskRecord } from '@/types/board';

type UseBoardTasksArgs = {
  supabase: SupabaseClient | null;
  userId: string | null;
};

type UseBoardTasksResult = {
  tasks: TaskRecord[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  groupedTasks: Record<string, TaskRecord[]>;
  createTask: (values: TaskFormValues) => Promise<{ task: TaskRecord | null; error: string | null }>;
  updateTask: (
    taskId: string,
    values: TaskFormValues,
  ) => Promise<{ task: TaskRecord | null; error: string | null }>;
  moveTaskToStatus: (taskId: string, nextStatus: TaskRecord['status']) => Promise<string | null>;
};

const TASK_SELECT_COLUMNS = 'id,title,description,status,priority,due_date,position,created_at,user_id';

export function useBoardTasks({ supabase, userId }: UseBoardTasksArgs): UseBoardTasksResult {
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!supabase || !userId) {
      setTasks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('tasks')
      .select(TASK_SELECT_COLUMNS)
      .order('position', { ascending: true })
      .order('created_at', { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setLoading(false);
      return;
    }

    setTasks((data ?? []) as TaskRecord[]);
    setLoading(false);
  }, [supabase, userId]);

  const createTask = useCallback(
    async (values: TaskFormValues) => {
      if (!supabase || !userId) {
        return {
          task: null,
          error: 'Guest session unavailable. Please refresh and try again.',
        };
      }

      const todoTasks = tasks.filter((task) => task.status === 'todo');
      const maxPosition = todoTasks.reduce((max, task) => Math.max(max, task.position), -1);

      const insertPayload = {
        user_id: userId,
        title: values.title.trim(),
        description: values.description.trim() || null,
        status: values.status,
        priority: values.priority,
        due_date: values.dueDate || null,
        position: maxPosition + 1,
      };

      const { data, error: insertError } = await supabase
        .from('tasks')
        .insert(insertPayload)
        .select(TASK_SELECT_COLUMNS)
        .single();

      if (insertError) {
        return {
          task: null,
          error: insertError.message,
        };
      }

      const createdTask = data as TaskRecord;
      setTasks((prev) => [createdTask, ...prev]);
      return {
        task: createdTask,
        error: null,
      };
    },
    [supabase, userId, tasks],
  );

  const updateTask = useCallback(
    async (taskId: string, values: TaskFormValues) => {
      if (!supabase || !userId) {
        return {
          task: null,
          error: 'Guest session unavailable. Please refresh and try again.',
        };
      }

      const updatePayload = {
        title: values.title.trim(),
        description: values.description.trim() || null,
        status: values.status,
        priority: values.priority,
        due_date: values.dueDate || null,
      };

      const { data, error: updateError } = await supabase
        .from('tasks')
        .update(updatePayload)
        .eq('id', taskId)
        .eq('user_id', userId)
        .select(TASK_SELECT_COLUMNS)
        .single();

      if (updateError) {
        return {
          task: null,
          error: updateError.message,
        };
      }

      const updatedTask = data as TaskRecord;
      setTasks((prev) => prev.map((task) => (task.id === taskId ? updatedTask : task)));
      return {
        task: updatedTask,
        error: null,
      };
    },
    [supabase, userId],
  );

  const moveTaskToStatus = useCallback(
    async (taskId: string, nextStatus: TaskRecord['status']) => {
      if (!supabase || !userId) {
        return 'Guest session unavailable. Please refresh and try again.';
      }

      const currentTask = tasks.find((task) => task.id === taskId);
      if (!currentTask) {
        return 'Task not found.';
      }

      const targetStatusTasks = tasks.filter(
        (task) => task.status === nextStatus && task.id !== currentTask.id,
      );
      const nextPosition =
        targetStatusTasks.length > 0
          ? Math.max(...targetStatusTasks.map((task) => task.position)) + 1
          : 0;

      const previousTasks = tasks;
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, status: nextStatus, position: nextPosition } : task,
        ),
      );

      const { data, error: updateError } = await supabase
        .from('tasks')
        .update({
          status: nextStatus,
          position: nextPosition,
        })
        .eq('id', taskId)
        .eq('user_id', userId)
        .select(TASK_SELECT_COLUMNS)
        .single();

      if (updateError) {
        setTasks(previousTasks);
        return updateError.message;
      }

      setTasks((prev) => prev.map((task) => (task.id === taskId ? (data as TaskRecord) : task)));
      return null;
    },
    [supabase, userId, tasks],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchTasks();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchTasks]);

  const groupedTasks = useMemo<Record<string, TaskRecord[]>>(() => {
    const seed: Record<string, TaskRecord[]> = {};
    for (const column of BOARD_COLUMNS) {
      seed[column.id] = [];
    }

    for (const task of tasks) {
      if (!seed[task.status]) {
        seed[task.status] = [];
      }

      seed[task.status].push(task);
    }

    return seed;
  }, [tasks]);

  return {
    tasks,
    loading,
    error,
    refetch: fetchTasks,
    groupedTasks,
    createTask,
    updateTask,
    moveTaskToStatus,
  };
}
