# Security Specification — Lights & Tunes Firestore Rules

## Data Invariants
1. **Default Deny**: All unmatched paths are denied for read and write.
2. **PII Isolation (`/users/{userId}`)**: Creators can read only their own user document (`get`), never `list` other users. Only admins may list all creator accounts.
3. **Privilege Escalation Prevention**:
   - Self-created `/users/{userId}` documents MUST have `role == 'creator'`, `uid == request.auth.uid`, and `computeSeconds <= 10800`.
   - Self-updates to `/users/{userId}` CANNOT modify `role`, `uid`, `email`, or `createdAt`, and CANNOT increase `computeSeconds` unless an admin performs the update.
   - Admin status is determined strictly via `/admins/{uid}` existence or the verified bootstrap admin email (`shuvo.razi@gmail.com` with `email_verified == true`).
4. **Ownership Scoping**:
   - `/projects/{projectId}`, `/projects/{projectId}/assets/{assetId}`, `/jobs/{jobId}`, and `/ledger/{entryId}` are readable/writable only by `ownerId == request.auth.uid` or an admin.
   - `ownerId` and `createdAt` are immutable after creation.
5. **Immutable Records**:
   - `/ledger/{entryId}` entries cannot be updated or deleted after creation.
   - `/auditLogs/{logId}` entries can only be read and created by admins, and never updated or deleted.
6. **Invite Code Protection**:
   - Only admins can create or delete `/invites/{inviteId}` documents.
   - Authenticated creators can decrement `usesLeft` by exactly 1 when `active == true` and `usesLeft > 0` during redemption.
7. **String Length & Schema Enforcement**:
   - Every collection validates required keys, disallows unknown keys via `hasOnly`, and bounds string lengths to prevent storage abuse.

## Dirty Dozen Attack Payloads (Must All Fail)
1. Unauthenticated read of `/users/u1` -> DENY
2. Unauthenticated read of `/projects/p1` -> DENY
3. Creator listing `/users` -> DENY
4. Creator creating `/users/{self}` with `role: 'admin'` -> DENY
5. Creator updating `/users/{self}` to increase `computeSeconds` from `5000` to `999999` -> DENY
6. Creator reading another user's `/projects/otherProject` -> DENY
7. Creator hijacking `ownerId` on `/projects/p1` update -> DENY
8. Creator updating or deleting an immutable `/ledger/l1` entry -> DENY
9. Creator creating an `/invites/fake` code -> DENY
10. Creator updating `/invites/inv1` to increase `usesLeft` or change `grantHours` -> DENY
11. Creator reading or writing `/auditLogs/a1` -> DENY
12. Creator writing a 500,000-character string into `Project.name` -> DENY
