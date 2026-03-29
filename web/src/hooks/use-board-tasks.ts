'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { BOARD_COLUMNS } from '@/lib/board/config';
import type { TaskRecord } from '@/types/board';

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
};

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
      .select('id,title,description,status,priority,due_date,position,created_at,user_id')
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
  };
}
