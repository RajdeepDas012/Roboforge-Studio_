# Security Specification — RoboForge Studio

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. A `RobotProject` document at `/projects/{projectId}` must always carry `ownerId == request.auth.uid` on creation and can never transfer `ownerId` on update.
3. `createdAt` is immortal after creation and must equal `request.time` on `create`. `updatedAt` must equal `request.time` on `create` and `update`.
4. All arrays (`components` <= 40, `wires` <= 80) and strings (`name` 1–100, `code` <= 40000, `displayName` <= 120, `email` <= 200, `photoURL` <= 500) are strictly bounded.
5. No shadow/ghost fields are allowed on create (`keys().hasOnly(...)`) or update (`affectedKeys().hasOnly(...)`).
6. List queries on `/projects` enforce `resource.data.ownerId == request.auth.uid` server-side.
7. Default-deny catch-all closes every other path including `/test/connection`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated read/write** to `/projects/p1` -> `PERMISSION_DENIED`.
2. **Cross-user profile read** (`uidA` reads `/users/uidB`) -> `PERMISSION_DENIED`.
3. **Spoofed ownerId** (`uidA` creates `/projects/p2` with `ownerId: "uidB"`) -> `PERMISSION_DENIED`.
4. **Owner reassignment** (`uidA` updates `/projects/p1` changing `ownerId: "uidB"`) -> `PERMISSION_DENIED`.
5. **Shadow field on create** (`isAdmin: true` injected on `/users/uidA`) -> `PERMISSION_DENIED`.
6. **Shadow field on update** (`verified: true` injected on `/projects/p1`) -> `PERMISSION_DENIED`.
7. **Unverified email write** (`email_verified: false` attempts create on `/projects/p3`) -> `PERMISSION_DENIED`.
8. **Oversized document ID** (`projectId` of 300 chars) -> `PERMISSION_DENIED`.
9. **Code payload bomb** (`code` string of 80,000 chars) -> `PERMISSION_DENIED`.
10. **Array flooding** (`components` array with 50 items, exceeding max 40) -> `PERMISSION_DENIED`.
11. **Forged timestamp** (`createdAt` or `updatedAt` set to past client date instead of `request.time`) -> `PERMISSION_DENIED`.
12. **Blanket list scraping** (`uidA` lists `/projects` without `where('ownerId', '==', uidA)`) -> `PERMISSION_DENIED`.
