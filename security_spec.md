# Security Specification — Estate Administrasi Firestore Rules

## 1. Data Invariants
1. Every document in `/users/{userId}` belongs strictly to `request.auth.uid == userId` (PII isolation); no unauthenticated or non-owner user may read or write another user's email or profile.
2. Every estate document `/estates/{estateId}` has an immutable `ownerId == request.auth.uid` established at creation; non-owners cannot read, modify, or delete it.
3. Every subcollection document (`blocks`, `productionLogs`, `fertilizerLogs`, `workPlans`, `operationalLogs`, `members`) under `/estates/{estateId}` enforces the Master Gate: single-document `get`, `create`, `update`, and `delete` verify that the parent `/estates/$(estateId)` exists and belongs to `request.auth.uid` (or bootstrapped admin).
4. All `allow list` queries evaluate `resource.data.ownerId == request.auth.uid` directly without calling `get()` or `exists()`.
5. All document IDs are validated via `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
6. All strings enforce explicit `.size()` bounds; all timestamps (`createdAt`, `updatedAt`) enforce `== request.time` on creation/update; `createdAt`, `ownerId`, and `estateId` are immutable on update.
7. Terminal state locking: completed `workPlans` (`status == 'Selesai'`) cannot be mutated by non-admins.
8. Verified users only: every write requires `request.auth.token.email_verified == true`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Read/Write**: Read `/estates/est-1/blocks/b1` with `auth = null` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection (Ghost Field)**: Create block with extra `isAdmin: true` -> rejected by `keys().hasOnly(...)`.
3. **Identity Spoofing on Create**: User A creates `/estates/est-2` with `ownerId: "userB"` -> rejected by `incoming().ownerId == request.auth.uid`.
4. **Email Spoofing (Unverified Admin Email)**: Token with `email: "stdwinandang.kuntoro@gmail.com"` and `email_verified: false` -> rejected by `email_verified == true`.
5. **PII Leak Attempt**: User B reads `/users/userA` or `/estates/est-a/members/m1` -> rejected by owner check.
6. **Blanket List Scraping**: User B queries `/estates` without owner filter -> rejected because `resource.data.ownerId == request.auth.uid` fails for User A's docs.
7. **ID Poisoning (1.5KB Document ID)**: Create `/estates/est-1/blocks/<1500 chars>` -> rejected by `isValidId(blockId)`.
8. **Orphaned Sub-Document Write**: Create `/estates/nonexistent/blocks/b1` -> rejected by parent `exists()` + `get()` Master Gate.
9. **Immutable Field Tampering**: Update block changing `ownerId` or `createdAt` -> rejected by immutability checks.
10. **Client Timestamp Forgery**: Create `productionLog` with backdated `createdAt` (`!= request.time`) -> rejected by `incoming().createdAt == request.time`.
11. **Terminal State Bypass**: Update `workPlan` already in `status == 'Selesai'` back to `'Berjalan'` as non-admin -> rejected by terminal lock.
12. **Value Poisoning / Oversized Notes**: Update `operationalLog` with 10,000-char `notes` or non-number `actualValue` -> rejected by `isValidOperationalLog(incoming())`.
