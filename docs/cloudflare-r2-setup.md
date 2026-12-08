# Cloudflare R2 setup

Create a Cloudflare account with R2 enabled. R2 billing and free allowances can change; check the current [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/) before creating a bucket. No credentials are included in Git.

1. Create private bucket `glaze-nails-drafts` and delivery bucket `glaze-nails-media`. Keep public access off for the drafts bucket.
2. Attach a custom domain such as `media.yourdomain.com` to the delivery bucket. Keep the bucket's `r2.dev` development URL disabled for production. Record its HTTPS base URL as `R2_PUBLIC_BASE_URL`.
3. Create an R2 API token scoped to object read/write for only these two buckets. Record the account ID, access key and secret key. Put them in the Next.js host's **server-only** environment: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PRIVATE_BUCKET`, `R2_PUBLIC_BUCKET`, `R2_PUBLIC_BASE_URL`.
4. Generate a random secret of at least 32 characters for `MEDIA_API_SECRET`, and set the identical value in both the Next.js server environment and the Convex deployment environment. Set `R2_PUBLIC_BASE_URL` in Convex as well. Do not use `NEXT_PUBLIC_` for credentials or the signing secret.
5. Configure CORS on the private bucket for your exact website origin(s). Allow `PUT` and `GET`, `Content-Type`, and `ETag`; do not use a wildcard origin for authenticated editing. Example:

```json
[{"AllowedOrigins":["https://glaze.example.com","http://localhost:3001"],"AllowedMethods":["PUT","GET"],"AllowedHeaders":["Content-Type"],"ExposeHeaders":["ETag"],"MaxAgeSeconds":3600}]
```

6. Restart/redeploy Next.js after setting the variables so `next.config.ts` allows the media domain. Deploy Convex functions with `npm run convex:dev` for development or `npm run convex:deploy` only when you have authorized production deployment.
7. Sign in with an existing approved admin account. Visit `/admin/media`, upload a small JPEG, add title and alt text, publish it, select it in a product editor and verify desktop/mobile image delivery. Also test MP4 seeking (HTTP 206 range response), a failed upload and a draft preview. Ensure anonymous users cannot open admin functions. Archive the test asset only after removing its product reference.

The R2 origin should return byte-range responses for video playback; verify this against the actual custom domain. Public CDN objects use long immutable caching and are not automatically invalidated when a record is archived. For access revocation, remove the public object and address CDN cache separately. No such destructive operation is automated in this project.
