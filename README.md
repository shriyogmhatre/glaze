# Glazee

Source repository: [shriyogmhatre/glaze](https://github.com/shriyogmhatre/glaze).

Next.js App Router storefront and Convex CMS, recreated from the five screens in the supplied MagicPath canvas. The design calls the brand **Glazee**, so that spelling is preserved. Original artwork, nail photographs, Cormorant Garamond font files, sage palette, rounded cards, and page structure are included locally.

## Run locally

Use **Node.js 24 LTS**. The installed Convex version requires Node 22 or later; the complete toolchain requires at least 22.12. Older Node versions can fail while processing Tailwind CSS.

```sh
nvm install
nvm use
npm ci
npm run dev -- --port 3001
```

Open http://localhost:3001. This fixed origin matches the connected development authentication configuration.

| Route                              | Purpose                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| `/`                                | Home, rotating hero, category cards, featured products, celebrity posts, reviews, FAQs |
| `/shop`                            | Filterable product collection, wishlists, quick view and image galleries               |
| `/cart`                            | Persistent bag, stock-aware quantities, coupons, shipping and checkout preview         |
| `/booking`                         | Calendar, customer details, complimentary trial reservation and confirmation           |
| `/admin`                           | Products, images, categories, offers, celebrity posts, bookings and store settings     |
| `/about`, `/tutorial`, `/policies` | Supporting pages linked from the design                                                |

Without environment variables, the application runs in **local demo mode**. CMS records and compressed image data are saved in IndexedDB; bag, wishlist and theme preferences use localStorage. Changes synchronize between tabs on the same origin. Demo content is browser-specific and is not a shared client CMS. The admin console labels this explicitly. Clearing the site’s browser storage resets the demo to the reference sample content.

### Try the CMS

1. Open `/admin`, then **Add New Product**.
2. Add a name, category, whole-rupee price, stock, description and at least one image.
3. Save as **Draft** to keep it private, or **Published** to show it in `/shop`.
4. Enable **Feature in the home page best sellers** to show it on the home page.
5. Archive a product to hide it. Enable **Show archived**, edit its status, and publish to restore it.

The first uploaded image is the cover. Up to six images are supported. Each image has an editable accessible description. Categories and celebrity posts also support image uploads. Renaming a category updates its assigned products. Trial bookings appear in the admin console and can be confirmed or cancelled.

## Convex + Better Auth

Authentication runs inside Convex using its official Better Auth component. **No separate authentication account is required.** The connected development project is [Glazee in Convex](https://dashboard.convex.dev/t/shriyog-mhatre/glazee/fastidious-sockeye-558). This workspace's ignored `.env.local` already points to it. Use `npm run dev -- --port 3001` and open **http://localhost:3001**; the backend's `SITE_URL` must match this origin exactly.

The local demo and live backends are separate. Connecting Convex does not upload browser demo data or personal information. In connected mode the catalogue comes from Convex, and images go to Convex File Storage.

### Configure a fresh environment

1. Create/sign in to your Convex account. Copy `.env.example` to `.env.local` only on a fresh checkout (do not overwrite an existing configuration).
2. Run `npm run convex:dev` and select the intended project/deployment. The CLI writes `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL` (`.convex.cloud`) and `NEXT_PUBLIC_CONVEX_SITE_URL` (`.convex.site`). Both public URLs are required for live mode; leaving both blank enables the isolated demo.
3. Set the backend environment. Generate a unique secret and pipe it directly into the CLI; do not put it in browser variables, command history or Git:

```sh
node -e 'process.stdout.write(require("node:crypto").randomBytes(48).toString("base64url"))' | npx convex env set BETTER_AUTH_SECRET
npx convex env set SITE_URL http://localhost:3001
```

4. Provision an administrator through an **internal** action available only to authenticated Convex project operators:

```sh
npx convex run provisioning:createAdmin '{"email":"owner@example.com","name":"Store Owner"}'
```

It returns a Better Auth `userId` and a setup URL expiring in 30 minutes. Treat the URL as a credential and give it only to the intended administrator. They open the URL and choose their own password (at least 12 characters). The generated temporary password is never returned. Running the action again for an existing account issues a new reset link; it does not immediately change their password.

5. Approve that returned **Better Auth user ID** (not an email address):

```sh
npx convex env set ADMIN_SUBJECTS returned_user_id
```

For several administrators use comma-separated user IDs, retaining existing IDs when adding someone. Removing an ID revokes CMS access. Keep the allowlist in Convex. Public registration is disabled. Every admin query and mutation validates the current session, expiry, session-to-user binding and allowlist, including signed upload URL generation and file registration. Signing out or resetting a password revokes the session; cookies alone cannot grant catalogue access.

6. Restart Next.js with `npm run dev -- --port 3001`, open `/admin`, and sign in. On an empty catalogue, **Load reference sample content** imports the supplied design examples. Alternatively create categories, then actual products. Published changes appear automatically on the public pages through Convex subscriptions. Drafts and customer booking details remain private.

### Password recovery

The operator setup action works without an email service. For self-service password recovery, optionally create a [Resend](https://resend.com) account, verify your sender domain, and set `RESEND_API_KEY` and `AUTH_EMAIL_FROM` in Convex. Configure a verified sender such as `Glazee Studio <studio@your-domain.com>`. Until both values are set, the reset-email form is disabled and directs administrators to the owner. Reset links expire after 30 minutes and invalidate old sessions. Sign-in attempts are limited to five per minute per client IP.

Generated Convex bindings and `convex/tsconfig.json` are checked in. `convex dev` regenerates bindings after backend changes; commit those changes. Deployment secrets and account credentials stay out of Git.

References: [Convex Better Auth Next.js integration](https://labs.convex.dev/better-auth/framework-guides/next), [Better Auth email and password](https://better-auth.com/docs/authentication/email-password).

## Image storage recommendation

**Convex File Storage + Next.js Image** is the simplest fit here. You already need Convex, so images and product records share one backend and access model. No additional upload service or cloud account is necessary.

- JPEG, PNG, WebP and AVIF input, up to 5 MB per image; SVG uploads are rejected.
- Browser decoding and resizing to a maximum 2,000-pixel edge, then WebP compression before upload. This also removes image metadata from the processed output.
- Admin-only signed upload URLs; storage IDs are saved in product records.
- Server-side MIME/size validation and registration checks before products can reference uploaded files.
- Next.js Image supplies responsive sizes and AVIF/WebP delivery for real Convex URLs. Local demo data URLs bypass the optimizer.
- Original reference artwork and fonts are self-hosted in `public/`, avoiding external image hotlinks and font requests.

Use Cloudinary later if the client needs a dedicated media library, advanced cropping or transformations, background removal, or a large editorial asset workflow. It would add another service and integration here. [Convex upload documentation](https://docs.convex.dev/file-storage/upload-files).

Unused uploaded files are retained when an edit is cancelled or a reference is removed. Before a large production rollout, add an audited orphan-file retention/cleanup policy. Archiving intentionally retains product images so products can be restored.

## Checkout and launch boundaries

The cart, coupons, totals, shipping details UI, payment-method UI and demo confirmation are implemented. **Payments and order fulfillment are not connected.** Local mode provides a clearly labelled confirmation preview. Connected mode disables payment submission until a gateway is implemented. No card details are collected, no charge is made, and no order is created by the preview.

A production checkout needs a selected gateway (for example Razorpay), server-side price/stock verification, signed gateway webhooks, idempotent order creation, stock reservation and fulfillment. Do not treat browser totals as authoritative payment amounts.

Trial reservations are functional in Convex and in the isolated demo. The server checks the booking window, validates contacts, prevents duplicate slots transactionally, and caps upcoming bookings per email. Trials begin tomorrow and can be booked up to 90 days ahead; dates/times use the studio’s India timezone. Public booking and newsletter endpoints need production anti-bot/rate-limiting before exposure to untrusted traffic. Email/SMS delivery is not configured; confirmation text does not claim to send messages.

The additional about/tutorial pages follow the visual style; they were not separate screens in the canvas. Store policies are visibly marked as pending launch approval instead of inventing legal terms. Replace the original design’s sample testimonials and celebrity content with approved client content before launch.

## Typography

Typography is matched to the reference's Cormorant Garamond, serif product/logo styles, and Inter checkout text. Font weights, responsive sizes, line-heights, letter-spacing, and casing were compared against the rendered MagicPath screens and their responsive source styles. The measured heading values are recorded in `artifacts/typography-headings.json`; see `QA.md` for the comparison details.

## Validation

```sh
npm test
npm run typecheck
npm run build
npm start -- --port 3001
```

Tests use the in-memory Convex test harness. They cover closed registration, invitations, password reset token reuse, valid/invalid sign-in, expired/revoked/mismatched sessions, backend authorization, storage-image attachment, draft/publish/archive/restore visibility, slug uniqueness, image validation, category renaming, booking privacy and slot conflicts, stock-aware cart resolution, coupon expiry and post-discount shipping rules. Additional live development checks cover Better Auth sign-in and Convex storage; see `QA.md` for their scope.

Browser QA covers desktop and mobile layouts, light/dark themes, image upload processing, persistence, draft visibility, publishing, quick view, bag and coupon errors, booking submission, disabled controls, keyboard focus, Escape dismissal and focus restoration. The native dialog provides focus trapping and an inert background.

See `QA.md` for the final verification record and remaining limits.

For hosting later, use Vercel or another compatible Node host. Create a separate Convex production deployment, deploy with `npx convex deploy`, set both public URLs in the host, and configure a unique production `BETTER_AUTH_SECRET`, the real HTTPS domain as `SITE_URL`, and production admin user IDs. Provision the owner in that deployment. Preview domains need their own matching auth origin/backend configuration. The connected deployment here is development; production hosting and production credentials are not configured.
