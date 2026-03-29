import { describe, expect, it } from 'vitest';
import { isUserOwnedRecord } from '@/lib/board/security';

describe('security ownership checks', () => {
  it('allows records when auth user matches record owner', () => {
    expect(isUserOwnedRecord('user-1', 'user-1')).toBe(true);
  });

  it('rejects records when auth user does not match record owner', () => {
    expect(isUserOwnedRecord('user-1', 'user-2')).toBe(false);
    expect(isUserOwnedRecord(null, 'user-2')).toBe(false);
  });
});
