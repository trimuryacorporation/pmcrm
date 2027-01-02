import assert from 'node:assert/strict';
import test from 'node:test';
import { onboardingAccessPermissions } from '../src/models/User.js';
import { getValidSessionExpiry } from '../src/utils/userSessions.js';

test('new onboarding accounts receive only Operations view access', () => {
  const permissions = onboardingAccessPermissions();
  assert.equal(permissions.projects.view, true);
  assert.equal(permissions.tasks.view, true);
  assert.equal(permissions.allocation.view, true);
  assert.equal(permissions.projects.create, false);
  assert.equal(permissions.tasks.create, false);
  assert.equal(permissions.allocation.create, false);
  assert.equal(permissions['dashboard-full'].view, false);
  assert.equal(permissions.clients.view, false);
  assert.equal(permissions.payments.view, false);
  assert.equal(permissions.sales.view, false);
});

test('multiple session tokens are independently accepted until their own expiry', () => {
  const now = Date.now();
  const firstExpiry = new Date(now + 60 * 60 * 1000);
  const secondExpiry = new Date(now + 2 * 60 * 60 * 1000);
  const user = {
    sessions: [
      { sessionId: 'browser-one', expiresAt: firstExpiry },
      { sessionId: 'browser-two', expiresAt: secondExpiry }
    ]
  };

  assert.equal(getValidSessionExpiry(user, 'browser-one', now).getTime(), firstExpiry.getTime());
  assert.equal(getValidSessionExpiry(user, 'browser-two', now).getTime(), secondExpiry.getTime());
  assert.equal(getValidSessionExpiry(user, 'unknown-browser', now), null);
  assert.equal(getValidSessionExpiry({ sessions: [{ sessionId: 'expired', expiresAt: new Date(now - 1) }] }, 'expired', now), null);
});

test('legacy single-session tokens remain valid through their original expiry', () => {
  const now = Date.now();
  const expiry = new Date(now + 60 * 60 * 1000);
  const user = { activeSessionId: 'legacy-browser', activeSessionExpiresAt: expiry };

  assert.equal(getValidSessionExpiry(user, 'legacy-browser', now).getTime(), expiry.getTime());
  assert.equal(getValidSessionExpiry(user, 'legacy-browser', expiry.getTime()), null);
});
