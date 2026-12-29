import assert from 'node:assert/strict';
import test from 'node:test';
import { hasRecentlyActiveSession } from '../src/controllers/authController.js';

test('login lock only applies to sessions with recent activity', () => {
  const now = Date.now();
  const validUntil = new Date(now + 60 * 60 * 1000);
  const activeSession = { activeSessionId: 'session', activeSessionExpiresAt: validUntil, lastSeenAt: new Date(now - 60 * 1000) };

  assert.equal(hasRecentlyActiveSession(activeSession, now), true);
  assert.equal(hasRecentlyActiveSession({ ...activeSession, lastSeenAt: new Date(now - 6 * 60 * 1000) }, now), false);
  assert.equal(hasRecentlyActiveSession({ ...activeSession, activeSessionExpiresAt: new Date(now - 1) }, now), false);
  assert.equal(hasRecentlyActiveSession({ ...activeSession, lastSeenAt: undefined }, now), false);
});
