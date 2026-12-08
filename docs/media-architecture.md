# Media architecture and implementation status

The repository is a Next.js 16 App Router application with Tailwind, React, Convex and Better Auth. The existing `products`, `categories`, `posts` and `tutorials` records and Convex File Storage uploads remain intact. The new `media` table and `/admin/media` route are additive. Product images can reference a published media record with `mediaId`; old `/images/...` and Convex `storageId` values continue to work. No automatic migration is performed.

## Data flow

1. An authenticated admin requests `/api/media/start`. The Next server calls `media.begin` through Better Auth, creating a 15-minute upload record, and signs a direct R2 PUT to the private bucket.
2. The browser sends the original directly to R2. `/api/media/complete` checks the R2 object head, downloads it for size and file-signature validation, computes SHA-256, and runs Sharp to create non-upscaled 480, 960 and 1600-pixel WebP variants. The original and variants remain private. The Convex record becomes a draft only after processing succeeds.
3. An admin edits title, alt text, category and tags. `/api/media/preview` returns a short-lived private GET URL for drafts. The public query returns only `published` records.
4. `/api/media/publish` copies the video or optimized variants to the public bucket, verifies each object, then marks the record published with an expected version. Repeating the copy is safe. Public files use immutable cache headers and a dedicated delivery hostname.
5. The product editor and homepage hero settings can choose an existing published image. Their records store `mediaId`; the catalog resolves its large variant URL. Existing product image handling remains available.

The Next server holds R2 credentials. The `MEDIA_API_SECRET` is also set in Convex and gates completion/publishing mutations against direct browser calls. Better Auth validates each admin operation. The upload record stores an owner ID, and the route rechecks it before completion/preview/publishing.

## Current coverage

Implemented: two R2 buckets, short-lived signed PUT/GET, direct upload progress, up to three concurrent files, server-side size/MIME/signature checks, responsive WebP variants, drafts, private previews, immediate publication, archive/restore, text search, pagination, filters, metadata editing, storage estimate and product reuse. Images support JPEG/PNG/WebP up to 10 MB; videos support MP4/WebM up to 30 MB. The existing tutorial-video CMS still uses Convex File Storage.

Not yet implemented: scheduled publishing, multi-selection/bulk operations, sortable manual order, media references beyond products and the homepage hero, safe permanent deletion, duplicate deduplication, automated orphan cleanup, gallery/collection/service modules and broader homepage section controls, video poster generation, full sorting/date filters and performance measurements. These are not represented as working controls in the UI. The current storage estimate uses Convex metadata, not a provider bill. Drafts that were previously published may remain available at their CDN URL after unpublishing because immutable public objects are retained. Do not use unpublish as access revocation. Each failed retry currently starts a new upload session; cleanup of expired private objects is a follow-up operational task.

The first 48 published media items appear in the product picker; this is a temporary scale limit. `media.overview` scans all media records and should be replaced with counters when the library grows. Search is capped at 48 results. The current Next Image optimizer handles remote product photographs; R2 WebP variants avoid serving the original. The homepage hero uses a checked-in image by default and can use a published Media Library image; its existing layout remains unchanged.

## Operational boundaries

R2 credentials and a custom public domain have not been supplied. Code compiles and backend logic is tested in memory, but live R2 upload, CDN caching, range playback and Cloudflare CORS have not been exercised. No production deployment or migration has run. Do not publish the media library as ready for client use until the setup and live checks in `cloudflare-r2-setup.md` are complete. The additive schema and functions were synced to the connected Convex development deployment with `npx convex dev --once`; R2 secrets are not configured.
