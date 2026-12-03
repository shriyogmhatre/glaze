# Glazee

Private source repository: [shriyogmhatre/glaze](https://github.com/shriyogmhatre/glaze).

Next.js App Router storefront and Convex CMS, recreated from the five screens in the supplied MagicPath canvas. The design calls the brand **Glazee**, so that spelling is preserved. Original artwork, nail photographs, Cormorant Garamond font files, sage palette, rounded cards, and page structure are included locally.

## Run locally

Use **Node.js 24 LTS**. The installed Convex version requires Node 22 or later; the complete toolchain requires at least 22.12. Older Node versions can fail while processing Tailwind CSS.

```sh
nvm install
nvm use
npm ci
npm run dev
```

Open the Local URL printed by Next.js. The default port is 3000; Next.js chooses another port if it is already occupied.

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

## Connect Convex and Clerk

The demo and live backends are separate. Connecting the live backend does **not** upload browser demo data or personal information.

1. Create a Convex project and Clerk application in your own accounts.
2. In Clerk, create a JWT template using the **Convex** preset, named `convex`. Copy the issuer URL. Enable the admin sign-in method you want to use; public sign-ups do not grant CMS access.
3. Copy `.env.example` to `.env.local`.
4. Run `npm run convex:dev`. Complete the Convex CLI account/project setup. It writes `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` to `.env.local`.
5. Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` to `.env.local`.
6. Configure the Convex environment (replace the examples with your own values):

```sh
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-instance.clerk.accounts.dev
npx convex env set ADMIN_SUBJECTS user_your_clerk_user_id
```

For several administrators, use comma-separated Clerk **user IDs**. Keep `ADMIN_SUBJECTS` and the issuer configuration in Convex; never expose admin configuration through `NEXT_PUBLIC_` variables. A Clerk secret key is not needed by this application because server authorization occurs inside Convex.

7. Keep `npm run convex:dev` running and restart `npm run dev` in another terminal.
8. Sign in at `/admin`. On a completely empty catalogue, **Load reference sample content** imports the supplied design examples. Alternatively, create categories first, then add your actual products.

Every admin query and mutation checks the authenticated subject against the backend allowlist, including upload URL generation and image registration. Client route checks are only presentation. Public catalogue queries return published products, categories, posts and the announcement; customer booking details and drafts are excluded.

The checked-in `_generated` bootstrap bindings allow local development without an account. `convex.json` selects TypeScript code generation; `convex dev` regenerates the same files from your project. Commit regenerated bindings when connecting your deployment.

References: [Convex + Next.js](https://docs.convex.dev/client/nextjs/app-router), [Clerk integration](https://docs.convex.dev/auth/clerk).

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
npm start
```

Tests use the in-memory Convex test harness. They cover backend authorization, storage-image attachment, draft/publish/archive/restore visibility, slug uniqueness, image validation, category renaming, booking privacy and slot conflicts, stock-aware cart resolution, coupon expiry and post-discount shipping rules. These tests do not replace a staging check against the client’s actual Convex and Clerk accounts.

Browser QA covers desktop and mobile layouts, light/dark themes, image upload processing, persistence, draft visibility, publishing, quick view, bag and coupon errors, booking submission, disabled controls, keyboard focus, Escape dismissal and focus restoration. The native dialog provides focus trapping and an inert background.

See `QA.md` for the final verification record and remaining limits.

For hosting later, deploy this Next.js project to a compatible Node host, set the two public environment variables, deploy Convex functions, and configure the production Clerk instance and Convex admin allowlist. No hosting account or production backend is provisioned by this local project.
