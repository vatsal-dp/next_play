'use client';

import { useAuth } from '@/providers/auth-provider';

export function GuestBadge() {
  const { user } = useAuth();
  const shortId = user?.id ? user.id.slice(0, 8) : 'pending';

  return (
    <div className="guest-chip" aria-label="Current guest session">
      <span>Guest</span>
      <strong>{shortId}</strong>
    </div>
  );
}
