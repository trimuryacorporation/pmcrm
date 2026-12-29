export function getValidSessionExpiry(user, sessionId, now = Date.now()) {
  const session = user.sessions?.find((item) => item.sessionId === sessionId);
  const expiresAt = session?.expiresAt ?? (user.activeSessionId === sessionId ? user.activeSessionExpiresAt : null);
  if (!expiresAt) return null;

  const expiry = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  return Number.isFinite(expiry.getTime()) && expiry.getTime() > now ? expiry : null;
}
