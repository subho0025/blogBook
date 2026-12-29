# BlogBook · Development journal

[Project overview](../README.md) · [Architecture and flows](flowcharts.md)

What happens if someone starts a draft in one tab, signs into another account in a second tab, then publishes from the first? That question changed how BlogBook handles both writes and cached reads.

These notes trace four decisions from the [first working feed](https://github.com/subho0025/blogBook/commit/be52df4) through the [MVP](https://github.com/subho0025/blogBook/tree/fbb7add). Each entry links to the implementation and the pull requests behind it.

## Who owns a draft?

A valid session can belong to a different person from the one who opened the editor. If the server used only the current cookie, a stale tab could publish Alice’s draft under Bob’s name.

The editor stores draft text under a per-user key and sends `expectedAuthorId` with the post. Express gets the author from the verified session. When those IDs differ, the API returns `409 ACCOUNT_CHANGED` before uploading an image or inserting a row. The editor keeps the draft and rechecks the session. Publishing again requires an explicit action.

Editing and deletion use a related safeguard. Both database statements match the post ID **and** the signed-in author’s ID. Hiding the menu in the UI is only a convenience.

**Remaining risk.** A second click during submission is blocked. If the database commits and the response gets lost, a manual retry can still create a duplicate. A per-author request ID would let the server recognise a retry while allowing two intentional posts with the same text.

[Draft state](../frontend/src/hooks/useDraft.ts) · [Editor](../frontend/src/pages/WritePage.tsx) · [Post routes](../backend/src/routes/posts.ts)

[Publishing #1](https://github.com/subho0025/blogBook/pull/1) · [Ownership #2](https://github.com/subho0025/blogBook/pull/2) · [Profiles #3](https://github.com/subho0025/blogBook/pull/3)

## One reaction, three views

The same post can appear in the feed, on its own page and on the author’s profile. Updating just the clicked button leaves the other views behind. Refetching every list after each click also reloads unrelated posts.

The reaction hook updates the matching post in each cached view for the current viewer. A switch from Like to Dislike changes both counters immediately and sends one `PUT`. Clicking the active choice sends `DELETE`. PostgreSQL enforces one reaction per user and post.

The interesting case is a failed write after a newer response has arrived. Restoring an old feed snapshot could erase someone else’s update. The hook tracks which entries were replaced and revalidates those entries on failure. Otherwise it rolls back just the reaction if the optimistic choice is still visible.

[Reaction flow](flowcharts.md#optimistic-reactions) · [Cache updates](../frontend/src/hooks/useReactions.ts) · [Reactions and comments #4](https://github.com/subho0025/blogBook/pull/4)

## Deleting a comment without losing the discussion

Consider a thread with a parent, a reply and a reply to that reply. Deleting the middle comment should leave the last message reachable.

BlogBook keeps the middle row, replaces its text with `[deleted]` and hides its author on reads. The post’s visible comment count falls from three to two. The parent still has one direct child, so readers can expand that branch and reach the last message.

A new reply must point to a live parent on the same post. A transaction increments the parent’s reply count and inserts the reply together. A composite foreign key also prevents cross-post links at the database level.

[Thread example](flowcharts.md#threaded-comments) · [Comment schema](../backend/src/db/schema/comments.ts) · [Comment routes](../backend/src/routes/comments.ts)

## What happens when a dependency fails?

Image uploads introduced a write that spans Cloudinary and PostgreSQL. Later, Arcjet added a decision before requests reach the application. The useful question for each dependency was what the reader or writer should see when it fails.

| Failure | Behaviour in the MVP |
| --- | --- |
| Cloudinary rejects the upload | The API returns 502 before inserting the post. The editor keeps the draft. |
| The post insert fails after an upload | The API attempts to delete the uploaded asset. A failed cleanup is logged and can leave an orphan. |
| An idle database connection drops | The pool logs the error. Process health and database readiness have separate endpoints. |
| Arcjet cannot return a decision | Reads and sign-out continue. Other writes return 503. An explicit denial still blocks the request. |

The database change came from a local failure test. After a successful readiness check, stopping a disposable PostgreSQL instance caused the API process to exit. The [pool error listener](../backend/src/db/index.ts) handles idle connection failures. The two probes make the distinction observable. During a database outage, `GET /api/health` should still return 200 while `GET /api/health/db` returns 503.

[Image delivery](flowcharts.md#image-upload-and-delivery) · [Images #5](https://github.com/subho0025/blogBook/pull/5) · [API reliability #6](https://github.com/subho0025/blogBook/pull/6) · [UI and error feedback #7](https://github.com/subho0025/blogBook/pull/7)
