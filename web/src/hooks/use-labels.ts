'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { LabelTag } from '@/types/board';

type UseLabelsArgs = {
  supabase: SupabaseClient | null;
  userId: string | null;
};

type UseLabelsResult = {
  labels: LabelTag[];
  taskLabelMap: Record<string, string[]>;
  loading: boolean;
  error: string | null;
  createLabel: (name: string, color: string) => Promise<string | null>;
  setTaskLabels: (taskId: string, labelIds: string[]) => Promise<string | null>;
  getTaskLabels: (taskId: string) => LabelTag[];
};

export function useLabels({ supabase, userId }: UseLabelsArgs): UseLabelsResult {
  const [labels, setLabels] = useState<LabelTag[]>([]);
  const [taskLabelMap, setTaskLabelMap] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLabels = useCallback(async () => {
    if (!supabase || !userId) {
      setLabels([]);
      setTaskLabelMap({});
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const [{ data: labelsData, error: labelsError }, { data: taskLabelsData, error: taskLabelsError }] =
      await Promise.all([
        supabase.from('labels').select('id,user_id,name,color,created_at').order('created_at'),
        supabase.from('task_labels').select('task_id,label_id').order('created_at'),
      ]);

    if (labelsError) {
      setError(labelsError.message);
      setLoading(false);
      return;
    }

    if (taskLabelsError) {
      setError(taskLabelsError.message);
      setLoading(false);
      return;
    }

    const nextMap: Record<string, string[]> = {};
    (taskLabelsData ?? []).forEach((row) => {
      const taskId = row.task_id as string;
      const labelId = row.label_id as string;
      if (!nextMap[taskId]) {
        nextMap[taskId] = [];
      }
      nextMap[taskId].push(labelId);
    });

    setLabels((labelsData ?? []) as LabelTag[]);
    setTaskLabelMap(nextMap);
    setLoading(false);
  }, [supabase, userId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchLabels();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchLabels]);

  const createLabel = useCallback(
    async (name: string, color: string) => {
      if (!supabase || !userId) {
        return 'Guest session unavailable. Please refresh and try again.';
      }

      const { data, error: insertError } = await supabase
        .from('labels')
        .insert({
          user_id: userId,
          name: name.trim(),
          color,
        })
        .select('id,user_id,name,color,created_at')
        .single();

      if (insertError) {
        return insertError.message;
      }

      setLabels((prev) => {
        const next = [...prev, data as LabelTag];
        const deduped = new Map(next.map((label) => [label.id, label]));
        return Array.from(deduped.values());
      });
      return null;
    },
    [supabase, userId],
  );

  const setTaskLabels = useCallback(
    async (taskId: string, labelIds: string[]) => {
      if (!supabase || !userId) {
        return 'Guest session unavailable. Please refresh and try again.';
      }

      const { error: deleteError } = await supabase
        .from('task_labels')
        .delete()
        .eq('task_id', taskId)
        .eq('user_id', userId);

      if (deleteError) {
        return deleteError.message;
      }

      if (labelIds.length > 0) {
        const rows = labelIds.map((labelId) => ({
          task_id: taskId,
          label_id: labelId,
          user_id: userId,
        }));

        const { error: insertError } = await supabase.from('task_labels').insert(rows);
        if (insertError) {
          return insertError.message;
        }
      }

      setTaskLabelMap((prev) => ({
        ...prev,
        [taskId]: labelIds,
      }));
      return null;
    },
    [supabase, userId],
  );

  const labelLookup = useMemo(() => {
    const map = new Map<string, LabelTag>();
    labels.forEach((label) => map.set(label.id, label));
    return map;
  }, [labels]);

  const getTaskLabels = useCallback(
    (taskId: string) => {
      const labelIds = taskLabelMap[taskId] ?? [];
      return labelIds.map((labelId) => labelLookup.get(labelId)).filter(Boolean) as LabelTag[];
    },
    [taskLabelMap, labelLookup],
  );

  return {
    labels,
    taskLabelMap,
    loading,
    error,
    createLabel,
    setTaskLabels,
    getTaskLabels,
  };
}
