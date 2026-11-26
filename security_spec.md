# Security Specification & Payload Audit

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, or updated by `request.auth.uid == userId` with a verified email (`request.auth.token.email_verified == true`), and `uid` must match `userId`.
2. A `BuilderConfig` at `/users/{userId}/configs/{configId}` must have `ownerId == request.auth.uid`, valid `backdropTheme` and `cardWidth` enums, bounded string lengths, 1–20 sections, and `createdAt == request.time` on creation (`updatedAt == request.time` on create/update).
3. A `FormSubmission` at `/users/{userId}/submissions/{submissionId}` must have `ownerId == request.auth.uid`, bounded string fields, a map `values` payload, and immutable `createdAt == request.time`.
4. All document IDs (`userId`, `configId`, `submissionId`) must satisfy `isValidId()` (`^[a-zA-Z0-9_\-]+$`, length 1–128).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write on `/users/u1/configs/c1`.
2. Unverified email user writing `/users/u1`.
3. Cross-user read (`u2` reading `/users/u1/submissions/s1`).
4. Cross-user list query (`u2` listing `/users/u1/configs`).
5. Identity spoofing (`u1` creating config with `ownerId: "u2"`).
6. Shadow field injection (`u1` creating config with `isAdmin: true`).
7. ID poisoning (`configId` > 128 chars or containing spaces/slashes).
8. Oversized string (`title` > 160 chars or `subtitle` > 400 chars).
9. Invalid enum (`backdropTheme: "neon-glow"`).
10. Timestamp tampering (`createdAt` set to client past date instead of `request.time`).
11. Mutating immutable field (`ownerId` or `createdAt` changed during `update`).
12. Oversized sections array (`sections.size() > 20`).
