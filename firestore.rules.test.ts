/**
 * Security Rules Specification Verification Matrix
 * Documents expected ALLOW / DENY behavior for Lights & Tunes Firestore rules.
 */
export interface SecurityTestCase {
  name: string;
  actor: 'anonymous' | 'creator_a' | 'creator_b' | 'admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expect: 'allow' | 'deny';
}

export const securityTestCases: SecurityTestCase[] = [
  { name: 'Unauthenticated read of user profile', actor: 'anonymous', operation: 'get', path: '/users/creator_a', expect: 'deny' },
  { name: 'Unauthenticated read of project', actor: 'anonymous', operation: 'get', path: '/projects/p1', expect: 'deny' },
  { name: 'Creator listing all users (PII leak)', actor: 'creator_a', operation: 'list', path: '/users', expect: 'deny' },
  { name: 'Creator reading own profile', actor: 'creator_a', operation: 'get', path: '/users/creator_a', expect: 'allow' },
  { name: 'Creator reading other creator profile', actor: 'creator_a', operation: 'get', path: '/users/creator_b', expect: 'deny' },
  { name: 'Creator creating project owned by self', actor: 'creator_a', operation: 'create', path: '/projects/p1', expect: 'allow' },
  { name: 'Creator reading other creator project', actor: 'creator_b', operation: 'get', path: '/projects/p1', expect: 'deny' },
  { name: 'Creator modifying immutable ledger entry', actor: 'creator_a', operation: 'update', path: '/ledger/l1', expect: 'deny' },
  { name: 'Creator creating invite code', actor: 'creator_a', operation: 'create', path: '/invites/inv1', expect: 'deny' },
  { name: 'Admin creating invite code', actor: 'admin', operation: 'create', path: '/invites/inv1', expect: 'allow' },
  { name: 'Creator reading audit logs', actor: 'creator_a', operation: 'list', path: '/auditLogs', expect: 'deny' },
  { name: 'Admin reading audit logs', actor: 'admin', operation: 'list', path: '/auditLogs', expect: 'allow' }
];
