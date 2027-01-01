# Security Specification — A Little Note 2027 (Two-Way Keepsake)

## 1. Data Invariants
1. **No Public Enumeration**: `allow list: if false;` on every collection (`notes`, `notes/{noteId}/photos`, `inboxes`). Nobody can scrape or enumerate other people's notes, photos, or replies.
2. **Immutable Keepsakes**: Once Person A seals a note (`notes/{noteId}`) and its photo slots (`notes/{noteId}/photos/{slotId}`), neither the note nor the photos can ever be overwritten or deleted.
3. **High-Entropy Capability IDs**: `noteId` and `inboxKey` must match `^[a-zA-Z0-9_\-]+$` with length `16..64`.
4. **Atomic Creation**: Creating a photo slot or inbox requires `existsAfter(/databases/$(database)/documents/notes/{noteId})`, enforced via Firestore `writeBatch`.
5. **Bounded Photo Blobs**: Each photo slot (`0`–`3`) strictly requires a JPEG data URL prefix (`data:image/jpeg;base64,`) and `size() <= 180000` bytes.
6. **Strict Status Transitions & Terminal Locking**:
   - On creation, `inboxes/{inboxKey}.status` MUST equal `"sent"`.
   - `"sent"` → `"opened"` may only modify `status` and `openedAt == request.time`.
   - `"sent"` / `"opened"` → `"replied"` may only modify `status`, `repliedAt == request.time`, and validated `reply`.
   - Once `status == "replied"`, ALL subsequent updates and deletes are denied permanently.
7. **Temporal Integrity & Immutability**: `createdAt`, `openedAt`, and `repliedAt` must match `request.time`. Core fields (`noteId`, `recipientName`, `mode`, `lang`, `isAnonymous`, `createdAt`) cannot change after creation.
8. **Zero Shadow Fields**: Strict `keys().hasAll(...)` + `keys().hasOnly(...)` on every `create`, and `affectedKeys().hasOnly(...)` on every `update`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. `list` query on `/notes` attempting to dump all user notes.
2. `list` query on `/inboxes` attempting to scrape private replies.
3. `create` `/notes/short` with ID shorter than 16 chars (ID brute-force attempt).
4. `create` `/notes/{id}` containing extra shadow field `isAdmin: true`.
5. `create` `/notes/{id}` with `note` length > 800 chars (payload bloat).
6. `create` `/notes/{id}` with `from: "Fake"` when `isAnonymous: true`.
7. `create` `/notes/{id}/photos/9` (out-of-range slot index outside `0..3`).
8. `create` `/notes/{id}/photos/0` with `dataUrl` not starting with `data:image/jpeg;base64,` or > 180,000 chars.
9. `create` `/inboxes/{key}` directly with `status: "replied"` (state shortcutting).
10. `update` `/inboxes/{key}` attempting to overwrite `noteId` or `recipientName` (immutability violation).
11. `update` `/inboxes/{key}` after `status` is already `"replied"` (terminal state overwrite).
12. `update` `/inboxes/{key}` with spoofed client timestamp `openedAt` != `request.time` or invalid `reply.choiceId`.
