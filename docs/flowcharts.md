# BlogBook · Architecture and flows

[Project overview](../README.md) · [Development journal](development-journal.md)

These diagrams redraw the development walkthroughs against the [MVP source](https://github.com/subho0025/blogBook/tree/fbb7add). Follow a request through the API, then explore three places where the application has to keep different views of the same data in sync.

[API routing](#api-routing) · [Reactions](#optimistic-reactions) · [Comments](#threaded-comments) · [Images](#image-upload-and-delivery)

## API routing

The order of the middleware matters. The process probe runs before Arcjet. Authentication requests reach Better Auth before Express parses JSON. Application routes then apply their own session, origin and input checks.

```mermaid
flowchart TD
    API["Express API"] -->|GET /api/health| Live["Process health"]
    API -->|Other API requests| Guard{"Arcjet decision"}
    Guard -->|Denied or challenged| Stop["403 or 429"]
    Guard -->|Allowed| Route["Route request"]
    Guard -->|Unavailable| Fallback{"Read or sign-out?"}
    Fallback -->|Yes| Route
    Fallback -->|No| Busy["503"]
    Route -->|Auth| Auth["Better Auth"]
    Route -->|Application| App["Post, profile and comment routes"]
    Route -->|GET /api/health/db| Probe["Database probe"]
```

The rate limiter counts requests by **IP address and policy** over a rolling minute. Sign-in and sign-up share a limit of 10. Uploads have a separate limit of 10, reads get 180 and other writes get 90. A rate-limit response includes `Retry-After`.

[Express setup](../backend/src/index.ts) · [Policy selection](../backend/src/middleware/security.ts) · [Arcjet rules](../backend/src/lib/arcjet.ts)

## Optimistic reactions

Suppose a viewer changes a Like to a Dislike. The card can show the new counts immediately because the previous choice is already in the cache.

```mermaid
sequenceDiagram
    participant U as Reader
    participant Q as React Query
    participant A as Posts API
    participant D as PostgreSQL
    U->>Q: Switch from Like to Dislike
    Q->>Q: Save prior choices for this viewer
    Q->>Q: Patch feed, detail and profile if cached
    Q-->>U: Likes decrease, dislikes increase
    Q->>A: PUT reaction with expected user ID
    alt Session matches and write succeeds
        A->>D: Upsert by user ID and post ID
        D-->>A: Saved reaction
        A-->>Q: 200 OK
        Q->>Q: Apply choice to any newly opened view
    else Request fails
        Q->>Q: Roll back unchanged optimistic entries
        Q->>Q: Revalidate entries replaced by newer data
        Q-->>U: Report failed update
    end
```

A guest who clicks Like first goes to sign-in. The return navigation carries the post, the choice and the signed-in viewer ID. The card clears that pending action and skips it if the viewer already liked the post. This prevents a second click from being simulated on an active Like.

[Reaction buttons](../frontend/src/components/ReactionButtons.tsx) · [Cache reconciliation](../frontend/src/hooks/useReactions.ts) · [Database key](../backend/src/db/schema/interactions.ts)

## Threaded comments

A reply belongs to the same post as its parent. The database enforces that rule with a foreign key from `(post_id, parent_id)` to `(post_id, id)`. Each expansion fetches one level of replies.

```mermaid
flowchart LR
    subgraph Before["Before deletion · 3 visible"]
        direction TB
        A["A · Original comment"] --> B["B · Reply"]
        B --> C["C · Nested reply"]
    end
    subgraph After["After deletion · 2 visible"]
        direction TB
        D["A · Original comment"] --> E["B · Deleted"]
        E --> F["C · Nested reply"]
    end
    Before -->|Delete B| After
    style E stroke-dasharray:5 4
```

| Field | Before | After | What it counts |
| --- | ---: | ---: | --- |
| Post `commentCount` | 3 | 2 | All non-deleted comments and replies |
| A’s `replyCount` | 1 | 1 | Direct children, including the deleted row |
| B’s `replyCount` | 1 | 1 | The remaining path to C |

The API hides B’s text and author. C remains readable, but the server rejects a new reply to B.

[Thread UI](../frontend/src/components/CommentItem.tsx) · [Read and write paths](../backend/src/routes/comments.ts) · [Post count](../backend/src/services/comments.ts)

## Image upload and delivery

**The post is public.** Cloudinary stores the asset with authenticated delivery. Anyone who can read the public image endpoint can still retrieve its bytes. The signed Cloudinary URL stays on the server.

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Express
    participant D as PostgreSQL
    participant C as Cloudinary
    B->>A: POST /api/posts with text and image
    A->>A: Check session, origin, file and author
    A->>C: Upload authenticated image
    C-->>A: Return public_id
    A->>D: Insert post with image_public_id
    alt Insert succeeds and transaction commits
        D-->>A: Saved post
        A-->>B: 201 with hasImage set to true
    else Insert fails before returning a row
        A->>C: Attempt to delete uploaded asset
        A-->>B: Return an error
    end
    Note over B,C: Later, a reader scrolls to the saved post
    B->>A: GET /api/posts/:id/image
    A->>D: Look up image_public_id
    D-->>A: Asset identifier
    A->>C: Fetch using a server-signed URL
    C-->>A: Image stream
    A-->>B: Stream image after type check
```

The browser loads images lazily. Each image that loads makes its own API request and uses the read budget. For example, one feed request plus six image loads accounts for seven reads, before session or profile requests.

[Upload parser](../backend/src/middleware/uploadImage.ts) · [Post routes](../backend/src/routes/posts.ts) · [Cloudinary service](../backend/src/services/cloudinary.ts) · [Image component](../frontend/src/components/PostImage.tsx)
