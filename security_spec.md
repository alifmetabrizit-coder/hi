# LMAO GAMING — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **User Profile Ownership (`/users/{userId}`)**:
   - Only an email-verified authenticated user whose `request.auth.uid == userId` may read or write `/users/{userId}`.
   - No PII (`email`, `password`, `phone`) is stored in `/users/{userId}`.
   - `uid` and `createdAt` are immutable after creation; `updatedAt` must equal `request.time`.
   - `username` must match `^[a-zA-Z0-9_]+$` and be 3..16 chars; `best` map may only contain valid game IDs.
2. **Public Leaderboard (`/leaderboard/{userId}`)**:
   - Contains zero PII; `isPublic` must be `true` and `xp` must be a non-negative integer.
   - Only the owning verified user (`request.auth.uid == userId`) may create, update, or delete their leaderboard entry.
   - `list` queries are strictly constrained to `resource.data.isPublic == true && resource.data.xp is int && resource.data.xp >= 0`.
3. **Online Bike Duel (`/duels/{duelCode}`)**:
   - `duelCode` must match `^[A-Z0-9]{4}$`.
   - Creating a duel requires `p1Uid == request.auth.uid`, `status == 'waiting'`, `p2Uid == ''`, `winner == ''`.
   - Joining a duel requires `existing().status == 'waiting'`, `existing().p2Uid == ''`, `incoming().p2Uid == request.auth.uid`, `incoming().status == 'racing'`, and `incoming().p1Uid != request.auth.uid` (no self-duel spoofing).
   - Progress/win updates are restricted strictly to `p1Uid` (only `p1Score`, optional terminal `status: 'done'` + `winner: 'p1'`, `updatedAt`) or `p2Uid` (only `p2Score`, optional terminal `status: 'done'` + `winner: 'p2'`, `updatedAt`).
   - Once `existing().status == 'done'`, the document is terminally locked and rejects all further updates.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Profile Create**: User A creates `/users/userB` with `uid: "userB"`.
2. **Shadow Field Injection on Profile**: User adds `isAdmin: true` or `role: "admin"` to `/users/{uid}`.
3. **Unverified Email Write**: Auth token has `email_verified: false` attempting to create `/users/{uid}`.
4. **Username Pattern Poisoning**: User sets `username` to `"<script>alert(1)</script>"` or a 500-char string.
5. **Timestamp Forgery on Profile**: Client sends a past/future client timestamp for `createdAt` or `updatedAt` instead of `request.time`.
6. **Negative / Overflow XP Injection**: Client writes `xp: -50` or `xp: "999999"` (string) to `/leaderboard/{uid}`.
7. **Unauthorized Leaderboard Overwrite**: User A attempts to update `/leaderboard/userB`.
8. **Blanket Unconstrained Duel ID**: Attacker creates `/duels/../../../../etc/passwd` or a 1KB key.
9. **State Shortcutting on Duel Create**: Creator sets `status: "done"` and `winner: "p1"` on initial creation.
10. **P2 Hijacking After Start**: Attacker attempts to overwrite `p2Uid` on a duel whose `status` is already `"racing"`.
11. **Opponent Score Tampering**: P1 attempts to modify `p2Score` or declare `winner: "p2"`.
12. **Terminal State Violation**: P1 or P2 attempts to change `winner` or `p1Score` after `status == "done"`.
