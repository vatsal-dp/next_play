'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { TeamMember } from '@/types/board';

type UseTeamMembersArgs = {
  supabase: SupabaseClient | null;
  userId: string | null;
};

type UseTeamMembersResult = {
  members: TeamMember[];
  assignmentMap: Record<string, string[]>;
  loading: boolean;
  error: string | null;
  createMember: (name: string, avatarColor: string) => Promise<string | null>;
  setTaskAssignees: (taskId: string, memberIds: string[]) => Promise<string | null>;
  getTaskMembers: (taskId: string) => TeamMember[];
};

export function useTeamMembers({ supabase, userId }: UseTeamMembersArgs): UseTeamMembersResult {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [assignmentMap, setAssignmentMap] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTeamData = useCallback(async () => {
    if (!supabase || !userId) {
      setMembers([]);
      setAssignmentMap({});
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const [{ data: membersData, error: membersError }, { data: assigneesData, error: assigneesError }] =
      await Promise.all([
        supabase.from('team_members').select('id,user_id,name,avatar_color,created_at').order('created_at'),
        supabase.from('task_assignees').select('task_id,member_id').order('created_at'),
      ]);

    if (membersError) {
      setError(membersError.message);
      setLoading(false);
      return;
    }

    if (assigneesError) {
      setError(assigneesError.message);
      setLoading(false);
      return;
    }

    const nextMap: Record<string, string[]> = {};
    (assigneesData ?? []).forEach((row) => {
      const taskId = row.task_id as string;
      const memberId = row.member_id as string;
      if (!nextMap[taskId]) {
        nextMap[taskId] = [];
      }
      nextMap[taskId].push(memberId);
    });

    setMembers((membersData ?? []) as TeamMember[]);
    setAssignmentMap(nextMap);
    setLoading(false);
  }, [supabase, userId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchTeamData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchTeamData]);

  const createMember = useCallback(
    async (name: string, avatarColor: string) => {
      if (!supabase || !userId) {
        return 'Guest session unavailable. Please refresh and try again.';
      }

      const { data, error: insertError } = await supabase
        .from('team_members')
        .insert({
          user_id: userId,
          name: name.trim(),
          avatar_color: avatarColor,
        })
        .select('id,user_id,name,avatar_color,created_at')
        .single();

      if (insertError) {
        return insertError.message;
      }

      setMembers((prev) => {
        const next = [...prev, data as TeamMember];
        const deduped = new Map(next.map((member) => [member.id, member]));
        return Array.from(deduped.values());
      });
      return null;
    },
    [supabase, userId],
  );

  const setTaskAssignees = useCallback(
    async (taskId: string, memberIds: string[]) => {
      if (!supabase || !userId) {
        return 'Guest session unavailable. Please refresh and try again.';
      }

      const { error: deleteError } = await supabase
        .from('task_assignees')
        .delete()
        .eq('task_id', taskId)
        .eq('user_id', userId);

      if (deleteError) {
        return deleteError.message;
      }

      if (memberIds.length > 0) {
        const insertRows = memberIds.map((memberId) => ({
          task_id: taskId,
          member_id: memberId,
          user_id: userId,
        }));

        const { error: insertError } = await supabase.from('task_assignees').insert(insertRows);
        if (insertError) {
          return insertError.message;
        }
      }

      setAssignmentMap((prev) => ({
        ...prev,
        [taskId]: memberIds,
      }));
      return null;
    },
    [supabase, userId],
  );

  const memberLookup = useMemo(() => {
    const map = new Map<string, TeamMember>();
    members.forEach((member) => map.set(member.id, member));
    return map;
  }, [members]);

  const getTaskMembers = useCallback(
    (taskId: string) => {
      const memberIds = assignmentMap[taskId] ?? [];
      return memberIds.map((memberId) => memberLookup.get(memberId)).filter(Boolean) as TeamMember[];
    },
    [assignmentMap, memberLookup],
  );

  return {
    members,
    assignmentMap,
    loading,
    error,
    createMember,
    setTaskAssignees,
    getTaskMembers,
  };
}
