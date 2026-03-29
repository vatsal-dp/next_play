export function isUserOwnedRecord(authUserId: string | null, recordUserId: string) {
  if (!authUserId) {
    return false;
  }

  return authUserId === recordUserId;
}
