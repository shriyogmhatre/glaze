# Glazee

Source repository: [shriyogmhatre/glaze](https://github.com/shriyogmhatre/glaze).

Next.js App Router storefront with a Convex product and tutorial-video CMS and Better Auth. The current Glazee design uses dusty mauve (`#C9A9C5`), floral white (`#FFFAF0`), charcoal (`#313131`) and peach accents (`#FEC89A`), with Cormorant Garamond display type and Inter interface text. Photography and fonts are self-hosted; instructional artwork is original SVG.

## What you need

| Account or tool                                        | Required?                   | Purpose                                                                           |
| ------------------------------------------------------ | --------------------------- | --------------------------------------------------------------------------------- |
| Node.js 24 + npm                                       | Yes                         | Run the Next.js app and Convex CLI. The version is pinned in `.nvmrc`.            |
| Git + GitHub access                                    | Yes for cloning/pushing     | Download the source and save changes.                                             |
| [Convex](https://dashboard.convex.dev)                 | For the shared CMS          | Database, live product updates, administrator authentication, images and tutorial videos. |
| Better Auth                                            | Included in the code        | Runs inside Convex; no separate account or Clerk application is needed.           |
| [Cloudflare R2](https://developers.cloudflare.com/r2/) | For the new Media Library   | Private originals, public image variants and short videos.                       |
| [Vercel](https://vercel.com)                           | When publishing the website | Host the Next.js frontend. Another compatible Node host can also be used.         |
| [Resend](https://resend.com) + a sender domain you own | Optional                    | Send self-service password-reset emails.                                          |

A domain is optional for local development. No separate Cloudinary, UploadThing or video-hosting account is needed for the current upload implementation. Images and short tutorial clips use Convex File Storage.

## 1. Download and install

For a fresh checkout:

```sh
git clone https://github.com/shriyogmhatre/glaze.git Glaze
cd Glaze
nvm install
nvm use
npm ci
```

`nvm` is optional: if you do not use it, install Node.js 24 and run `npm ci`. Check your active version with `node --version`. Run all commands below from the project folder.

If you already have this project open, keep your existing `.env.local`; do not replace it with the example file. After pulling updates, run `npm ci` when the lockfile changes.

## 2. Choose how to run

### Quick demo without accounts

On a fresh checkout, leave both public Convex URLs unset. Then run:

```sh
npm run dev -- --port 3001
```

Open [http://localhost:3001](http://localhost:3001) and [the demo admin](http://localhost:3001/admin). If `.env.local` already contains a connected configuration, keep a private backup before changing it; both public URLs must be blank to enter demo mode.

Demo catalogue records, compressed images and tutorial videos live in that browser’s IndexedDB. Demo video files are limited to 10 MB each and remain in that browser. Bag, wishlist and theme preferences use localStorage. Changes synchronize between tabs on the same origin. Demo mode does not require sign-in and is not a shared client CMS. Clearing browser storage resets its content. Connecting Convex later does **not** import demo records or personal information.

### Connected development: everyday startup

This workspace is already connected to [the Glazee development deployment](https://dashboard.convex.dev/t/shriyog-mhatre/glazee/fastidious-sockeye-558). Its local configuration is ignored by Git, so another checkout needs the setup in section 3.

Keep these running in **two separate terminals**:

Terminal 1 — backend functions and generated bindings:

```sh
npm run convex:dev
```

Terminal 2 — website:

```sh
npm run dev -- --port 3001
```

Open [http://localhost:3001](http://localhost:3001). Use `localhost`, not `127.0.0.1`, and keep port **3001**: the connected backend’s `SITE_URL` must match the browser origin exactly. Stop either local process with `Ctrl+C`; this does not delete cloud data.

## 3. Connect Convex on a fresh checkout

### Select the backend

1. Sign in to Convex. To use the existing Glazee project, your account needs access to its team; access to the GitHub repository alone does not grant backend access.
2. Copy the example only if `.env.local` does not already exist:

```sh
cp .env.example .env.local
```

3. Run `npm run convex:dev`, complete CLI sign-in, and choose the intended team and project. For the existing project select team `shriyog-mhatre` and project `glazee`. Each developer may receive their own development deployment; verify the deployment selected by the CLI. Create a separate project only if you intend to start with a separate database.
4. Keep this process running. Check the `.env.local` values it writes. If the HTTP Site URL is missing, copy it from that same deployment in the Convex dashboard:

```dotenv
CONVEX_DEPLOYMENT=dev:your-deployment-name
NEXT_PUBLIC_CONVEX_URL=https://your-deployment-name.convex.cloud
NEXT_PUBLIC_CONVEX_SITE_URL=https://your-deployment-name.convex.site
```

Replace the examples with actual values. Both URLs must belong to the **same deployment**. `.convex.cloud` is used for data and subscriptions; `.convex.site` handles the auth HTTP routes.

### Configure a new deployment’s authentication

In a second terminal, configure the selected development deployment. **Skip secret generation if that deployment already has a valid secret.** Do not regenerate it on everyday startup.

```sh
node -e 'process.stdout.write(require("node:crypto").randomBytes(48).toString("base64url"))' | npx convex env set BETTER_AUTH_SECRET
npx convex env set SITE_URL http://localhost:3001
```

The generated secret goes directly to Convex, without being printed or placed in shell history. The backend requires at least 32 characters. Then provision the admin in section 4 and start Next.js in another terminal. Restart Next.js whenever public environment values change.

### Environment reference

| Variable                      | Where to set it                                  | Purpose                                                                                             |
| ----------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `CONVEX_DEPLOYMENT`           | Local `.env.local`; managed by the CLI           | Selects the development backend for CLI commands.                                                   |
| `NEXT_PUBLIC_CONVEX_URL`      | Local `.env.local`; frontend host for production | The deployment’s `.convex.cloud` URL.                                                               |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Local `.env.local`; frontend host for production | The same deployment’s `.convex.site` URL.                                                           |
| `SITE_URL`                    | Convex deployment environment                    | Exact frontend origin, e.g. `http://localhost:3001` locally or the real HTTPS domain in production. |
| `BETTER_AUTH_SECRET`          | Convex deployment environment                    | Unique random auth secret, configured once per deployment.                                          |
| `ADMIN_SUBJECTS`              | Convex deployment environment                    | Comma-separated approved Better Auth user IDs.                                                      |
| `RESEND_API_KEY`              | Convex deployment environment; optional          | Password-reset email delivery credential.                                                           |
| `AUTH_EMAIL_FROM`             | Convex deployment environment; optional          | Verified sender, e.g. `Glazee Studio <studio@example.com>`.                                         |

The public URLs identify the backend; they are not secret keys. Keep secrets, setup links and `.env.local` out of Git. `SITE_URL`, the secret and the allowlist belong in **Convex**, not in `NEXT_PUBLIC_` variables. This implementation does not require `NEXT_PUBLIC_SITE_URL` or any Clerk keys.

## 4. Create the administrator login

Public registration is disabled. A Convex project operator creates the account and explicitly approves its access.

1. With the backend deployed and auth configured, replace this example email/name and run:

```sh
npx convex run provisioning:createAdmin '{"email":"owner@example.com","name":"Store Owner"}'
```

2. The result includes `userId`, `activationUrl` and `expiresInMinutes`. Add the returned **Better Auth user ID**, not the email, to the backend allowlist:

```sh
npx convex env set ADMIN_SUBJECTS returned_user_id
```

For more than one administrator, retain existing IDs and provide a comma-separated list. Removing an ID revokes that account’s CMS access.

3. Give `activationUrl` only to the intended administrator. It is a sensitive setup link, valid for **30 minutes**. The site must be running at its configured `SITE_URL`; a localhost link must be opened on the computer running that preview. The administrator chooses a password of at least 12 characters. No password needs to be shared in chat or supplied to the CLI.
4. Open [the studio](http://localhost:3001/admin) or [sign-in page](http://localhost:3001/admin/login) and sign in with that email/password.

The internal action works without an email service and does not send the setup URL automatically. If a link expires, run the action again for that email. For an existing account this issues another reset link; the password changes only when a valid link is redeemed. Every admin query and mutation checks the current session, expiry, user binding and allowlist, including image-upload permissions.

**Current handoff:** the permanent owner’s account still needs their chosen email address. Temporary QA credentials were removed; there is no default admin email/password.

## 5. Add products and images

1. Open `/admin`. On a completely empty catalogue, **Load reference sample content** imports the supplied examples. The connected development deployment already contains 17 published reference products; replace sample content with approved client content before launch.
2. Create categories if needed, then select **Add New Product**.
3. Enter the name, category, whole-rupee price, stock, description and at least one image.
4. Choose photos from your device. The browser compresses them and uploads them to Convex File Storage; the first image becomes the cover. Up to six images are supported, with editable accessible descriptions.
5. Save as **Draft** to keep the product private, or **Published** to show it in `/shop`. Enable **Feature in the home page best sellers** to show it on the home page.
6. Open the shop in another tab. Published changes appear through Convex subscriptions without rebuilding the website.
7. Archive a product to hide it. To restore it, enable **Show archived**, edit its status and publish again.

Categories and celebrity posts also support uploads. Renaming a category updates assigned products. Trial bookings appear in the admin console and can be confirmed or cancelled.

| Route                              | Purpose                                                                |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `/`                                | Home, categories, featured products, celebrity posts, reviews and FAQs |
| `/shop`                            | Filterable collection, wishlists, quick view and image galleries       |
| `/cart`                            | Bag, quantities, coupons, shipping and checkout preview                |
| `/booking`                         | Trial calendar, customer details and reservations                      |
| `/admin`                           | Products, categories, offers, posts, bookings and settings             |
| `/admin/login`                     | Approved administrator sign-in                                         |
| `/admin/reset-password`            | Password setup/recovery using a valid token                            |
| `/about`, `/tutorial`, `/policies` | Supporting pages                                                       |

## 6. Optional password-reset emails

1. Create a Resend account and add a sender domain you own.
2. Add the DNS records Resend requests at your domain provider and wait for verification. See [Resend’s domain instructions](https://resend.com/docs/dashboard/domains/introduction).
3. Create a sending API key. Configure the key interactively so its value does not appear in command history, then set your verified sender:

```sh
npx convex env set RESEND_API_KEY
npx convex env set AUTH_EMAIL_FROM 'Glazee Studio <studio@your-verified-domain.com>'
```

4. Open **Forgot your password?**, request a link for an existing administrator and test delivery. Reset links expire after 30 minutes and password resets revoke old sessions.

Until both values are configured, reset-email submission stays disabled and directs administrators to the owner. The operator setup action remains available. These emails cover password recovery; booking confirmations and newsletters do not yet send email/SMS. Sign-in requests are rate limited; production proxy/IP handling should be checked on the chosen host.

## 7. Publish the website with Vercel

The current cloud backend is **development**, and production hosting is not configured. Use a separate production deployment and production administrator accounts.

1. Create a Vercel account and import `shriyogmhatre/glaze`. Use the Next.js preset, Node.js 24 and the project root.
2. Create/select the Glazee **production** deployment in Convex and deploy this backend with `npx convex deploy`. Confirm the intended project before deployment.
3. Configure production auth. Generate a different production secret once, then set the website’s real HTTPS origin:

```sh
node -e 'process.stdout.write(require("node:crypto").randomBytes(48).toString("base64url"))' | npx convex env set --prod BETTER_AUTH_SECRET
npx convex env set --prod SITE_URL https://your-website-domain.com
```

4. In Vercel’s **Production** environment set `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CONVEX_SITE_URL` to the production deployment’s URLs. Use `npm run build` as the build command for a manually managed backend. Deploy/redeploy after setting the variables; public variables are included during the build. Do not copy the local development deployment into the production configuration.
5. Provision the production owner separately and approve the returned production user ID:

```sh
npx convex run --prod provisioning:createAdmin '{"email":"owner@example.com","name":"Store Owner"}'
npx convex env set --prod ADMIN_SUBJECTS returned_production_user_id
```

6. Open the production setup link, choose the password, sign in, and verify a draft, upload and published product on the actual domain. Production starts with its own data; development products, files and accounts are not automatically copied.
7. For automated backend/frontend deployments on GitHub pushes, follow [Convex’s Vercel deployment guide](https://docs.convex.dev/production/hosting/vercel). Store the production `CONVEX_DEPLOY_KEY` only in the host’s protected environment and use its Convex deployment build command. In that flow the key selects the backend; do not commit it or copy the local `CONVEX_DEPLOYMENT` setting into Vercel.

Random Vercel preview domains need their own matching auth origin/backend configuration; previews are not automatically approved for the production admin. If the production domain changes, update Convex `SITE_URL` to match and test login and recovery links again. Configure optional Resend variables separately in production if email recovery is required.

## Troubleshooting

| Symptom                                               | Check                                                                                                                                                                                     |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App shows **Local demo** unexpectedly                 | Both public URLs are blank or unavailable to Next.js. Check `.env.local` and restart Next.js.                                                                                             |
| **Finish connecting your store**                      | Exactly one public URL is missing; configure both from the same deployment.                                                                                                               |
| Invalid origin / login cannot connect                 | Match `SITE_URL` to the exact browser protocol, hostname and port. Use `http://localhost:3001` locally. Confirm the `.site` URL and that backend auth variables/functions are configured. |
| Login succeeds but **Studio access required** appears | Add the account’s Better Auth user ID to `ADMIN_SUBJECTS` in the same deployment. An email or old provider ID does not grant access.                                                      |
| Shop is empty after connecting                        | The cloud catalogue is separate from the browser demo. Seed an empty catalogue or publish actual products in `/admin`.                                                                    |
| Uploaded product is missing from the shop             | Check that its status is Published. Draft and archived products stay private.                                                                                                             |
| Setup/reset link expired                              | Run the internal provisioning action again or request another recovery email if delivery is configured.                                                                                   |
| Forgot-password submission is disabled                | Configure both Resend variables, or use the operator setup action.                                                                                                                        |
| Too many sign-in attempts                             | Wait for the rate-limit window before retrying.                                                                                                                                           |
| Tailwind/Convex fails on an older Node version        | Activate Node.js 24 with `nvm use`, then run `npm ci`.                                                                                                                                    |
| Port 3001 is occupied                                 | Stop the process using that port, or choose another port and update the development Convex `SITE_URL` to match.                                                                           |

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

## Design and tutorial studio

The homepage has a photo-led editorial hero, orbital detailing, category filters, CMS-driven product cards, a studio moodboard, a tutorial preview and FAQs. Product cards keep prices and add-to-bag actions visible, support wishlists and quick view, and reveal an alternate uploaded image when available. Products without photography show an explicitly labelled colour study rather than unrelated stock photos.

`/tutorial` combines a photographic introduction, a searchable film library and six topic-filtered written guides: preparation, glue, tabs, removal, sizing and care. Published films open a native video player with keyboard controls, optional English captions, a transcript and a link to the related written guide. The film library appears when at least one video is published. Written guides remain available with step progress, previous/next controls and completion feedback. Application and removal guidance defers to the actual adhesive/kit instructions.

### Upload and publish tutorial videos

1. Connect Convex and provision the administrator using sections 3–4. Sign in at `/admin`, select **Tutorials**, then **Add video**.
2. Enter the lesson title, introduction, topic and related written guide.
3. Choose your own **MP4 or WebM**, up to **100 MB** per video in connected mode (**10 MB** in the local demo). H.264 MP4 is recommended for broad playback support. The browser checks the format and duration before uploading. Upload progress and cancellation are provided for videos and captions; failed replacements preserve the previously selected file.
4. Optionally upload a cover image (JPEG, PNG, WebP or AVIF, up to **5 MB**) and English captions in **WebVTT `.vtt`** format (up to **1 MB**).
5. Add a written transcript or visual description. Publishing requires a transcript of at least 20 characters or a caption attachment. Describe the actual lesson, including important visual steps.
6. Choose **Draft** to keep the lesson out of the public listing, or **Published** to show it immediately. **Display order** sorts films from the lowest number upwards. Save after uploads complete.
7. Use **Edit** to replace media or update details. Closing without saving keeps the previous saved version. **Archive** hides the tutorial; enable **Show archived** and **Restore draft** to recover it.

Video files upload directly to Convex using admin-authorized upload URLs. The backend checks stored MIME type, byte size, registration, metadata and permissions before saving. The public query returns only published lessons. There is no separate video-service account, transcoding, automatic captions, adaptive streaming or resumable upload; compress/export large recordings before upload and retry interrupted uploads. Cancelling a cover upload by closing the editor does not abort its underlying image request.

Convex media URLs are publicly accessible to anyone who already knows the URL, including files attached to drafts or archived lessons. Draft/archive status controls website discovery, not confidential media access. Replacing, cancelling or archiving does not permanently delete stored files; unreferenced media may need cleanup in the Convex dashboard. Never upload private recordings. Publish only client-approved lessons; this repository does not contain client tutorial videos.

Written guide content lives in `lib/tutorials.ts`; the video backend is `convex/tutorials.ts`, with editor, service and player components under `components/`. See `QA.md` for verification and remaining live-storage checks.

The original MagicPath foundation has been refreshed in response to the December 2026 design brief. Current references: [Nailcissist tutorial organisation](https://nailcissist.com/pages/tutorials), [Nailknack merchandising](https://nailknack.com/), [BTArtbox product-card reference](https://btartboxnails.com/collections/press-on-nails), [SOEZI brand reference](https://www.soezi.in/), and [Shopify’s current ecommerce UX guidance](https://www.shopify.com/blog/ux-design-trends). Competitor photography, logos, claims and review counts are not included. Earlier typography measurements in `artifacts/typography-headings.json` document the original design, not the current refreshed layouts.

## Animation and reduced motion

The interface uses lazy-loaded [Motion for React](https://motion.dev/docs/react-lazy-motion) for FAQ expansion and shared transitions. `Reveal` components add once-only viewport entrances to editorial content. Interactive containers fade without moving their hit targets; focusing a control cancels its reveal immediately. Server-rendered reveal content stays visible before JavaScript.

Buttons, navigation links, wishlists, cart badges, native dialogs and form steps use short CSS transitions. Product photography and guide illustrations respond to hover/focus. Step changes preserve immediate input or reading-heading focus, and header/footer theme controls stay synchronized.

`prefers-reduced-motion` disables viewport reveals and makes interactive Motion transitions immediate. Settings live in `components/motion.tsx`, `components/motion-features.ts`, `app/globals.css` and `app/studio.css`. The accessibility approach follows [Motion’s reduced-motion guidance](https://motion.dev/docs/react-accessibility). Browser verification and limits are recorded in `QA.md`.

## Central Media Library (Cloudflare R2)

An additive Media Library is available at `/admin/media` after Cloudflare R2 is configured. It stores private originals, creates 480/960/1600-pixel WebP variants for images, and lets an approved admin preview drafts and publish verified files. It supports JPEG/PNG/WebP images up to 10 MB and MP4/WebM videos up to 30 MB. The Product editor and homepage hero can reuse published Media Library images while existing Convex uploads remain compatible. The separate Tutorial video editor still uses Convex File Storage.

R2 requires two buckets, a scoped API token, a public custom domain and server-only variables. Copy placeholders from `.env.example`; set `MEDIA_API_SECRET` and `R2_PUBLIC_BASE_URL` in both the Next.js server and the Convex deployment. See [Cloudflare setup](docs/cloudflare-r2-setup.md), [architecture and exact implementation limits](docs/media-architecture.md), [admin guide](docs/media-management-guide.md), [migration](docs/media-migration.md) and [performance](docs/performance-optimization.md).

Cloudflare credentials have not been provided, so the R2 upload path has not been verified against a live bucket. This implementation does not include scheduled publishing, gallery/service editors and broader homepage controls or automatic orphan cleanup; the architecture document lists all remaining gaps. Existing admin features and site content continue to work.

## Validation

```sh
npm test
npm run typecheck
npm run build
npm start -- --port 3001
```

Tests use the in-memory Convex test harness. They cover closed registration, invitations, password reset token reuse, valid/invalid sign-in, expired/revoked/mismatched sessions, backend authorization, storage-image attachment, tutorial permissions and registered media validation, caption/transcript publishing requirements, video replacement, draft/publish/archive/restore visibility, slug uniqueness, image validation, category renaming, booking privacy and slot conflicts, stock-aware cart resolution, coupon expiry and post-discount shipping rules. Additional live development checks cover Better Auth sign-in and Convex storage; see `QA.md` for their scope.

Browser QA covers desktop and mobile layouts, light/dark themes, image upload processing, persistence, draft visibility, publishing, quick view, bag and coupon errors, booking submission, disabled controls, keyboard focus, Escape dismissal and focus restoration. The native dialog provides focus trapping and an inert background.

See `QA.md` for the final verification record and remaining limits.

For hosting later, use Vercel or another compatible Node host. Create a separate Convex production deployment, deploy with `npx convex deploy`, set both public URLs in the host, and configure a unique production `BETTER_AUTH_SECRET`, the real HTTPS domain as `SITE_URL`, and production admin user IDs. Provision the owner in that deployment. Preview domains need their own matching auth origin/backend configuration. The connected deployment here is development; production hosting and production credentials are not configured.
