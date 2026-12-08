# Glazee verification record

Verified locally on 3 December 2026 using Node.js 24 and the optimized Next.js build.

## Automated checks

- `npm run build`: passed; all application pages and the dynamic authentication API compile successfully.
- Strict TypeScript, including unused-local and unused-parameter checks: passed as part of the production build.
- `npm test`: 18 tests passed in three files.
- Dependency audit: zero known vulnerabilities at verification time. Patched `ws` and `@stablelib/ed25519` transitive versions are pinned through package overrides and the lockfile.
- Production server smoke test: passed.

The build script uses Next.js's supported Webpack compiler. Turbopack development works locally; its production CSS worker hit a local port-binding restriction in this execution environment, so the production build uses Webpack.

## Browser checks

| Area                    | Verification                                                                                                                                                                                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reference design        | Inspected all five MagicPath screens; reused the original artwork, photographs, typefaces, palette, gradients and card geometry. This was a visual review, not an automated pixel-difference comparison.                                                                                |
| Responsiveness          | All eight routes fit 375px without page-level horizontal overflow. Home, shop, booking and admin also checked at 320px, 768px and 1440px. Admin tables scroll inside their containers.                                                                                                  |
| Dark mode               | All routes checked at mobile width; desktop admin and mobile product form inspected. Selected sage surfaces use dark text for legibility.                                                                                                                                               |
| Upload                  | Selected an actual JPEG through the browser file chooser; verified WebP processing, preview, image description and save. Upload controls and save actions disable while processing.                                                                                                     |
| CMS publishing          | Created a product with a photo; saved it as a draft; reloaded and confirmed persistence; confirmed it was absent from the shop; published and confirmed it appeared with the uploaded photo.                                                                                            |
| Archiving               | Archived the temporary test product through the confirmation dialog; it disappeared from the public collection. Archived records can be restored.                                                                                                                                       |
| Product interaction     | Quick view, quantity controls, disabled decrement, wishlist state, hover-revealed add button, and add-to-cart checked.                                                                                                                                                                  |
| Cart                    | Persistence, stock-aware quantities, invalid coupon error, valid `GLAZE10` calculation, address fields, payment-method preview and explicit demo confirmation checked.                                                                                                                  |
| Booking                 | Disabled past dates, initial disabled Next, calendar selection, time selection, customer form autofocus, confirmation and appearance in admin checked. The temporary test booking was subsequently cancelled.                                                                           |
| Keyboard                | Visible 3px focus outline; autofocus for admin search, product/category/post/offer editors, storefront search, quick-view quantity, booking details and shipping name. Shift+Tab wraps inside dialogs; Escape closes, including with a filled search field, and restores trigger focus. |
| Errors and empty states | Missing product photo, invalid coupon and no search results checked. Server validation, authorization, empty image list, invalid image origin, duplicate slug, negative stock and booking conflicts covered by tests.                                                                   |

## Not verified or connected

- Production hosting and production Convex deployment: not configured. The connected cloud deployment is development. The permanent administrator account awaits the owner’s chosen email address.
- A real payment gateway, payment capture, production order creation, fulfillment, email/SMS, or production hosting: not connected. Checkout explicitly stays a preview.
- Automated screenshot pixel equality, screen-reader testing, a physical touch device, Safari/Firefox, and every possible network/storage failure were not tested.
- The about/tutorial/support pages follow the supplied visual language; the canvas did not contain separate designs for them. Store policies are marked as pending final launch content.

## Typography comparison

Compared the rendered reference and implementation at desktop breakpoints. Shared text in home, shop, booking, cart, and admin was checked for font size, weight, line-height, letter-spacing, and capitalization. Corrected label line-heights, card/title and FAQ tracking, action/button tracking, booking heading sizes, admin navigation/table typography, and the cart's Inter/serif treatment.

| Main heading | Desktop size / line-height | Mobile size / line-height | Weight |
| ------------ | -------------------------- | ------------------------- | ------ |
| Home hero    | 128 / 104.96 px            | 72 / 59.04 px             | 300    |
| Shop         | 96 / 84.48 px              | 60 / 52.8 px              | 600    |
| Booking      | 72 / 68.4 px               | 48 / 45.6 px              | 600    |
| Admin        | 48 / 48 px                 | 36 / 36 px                | 600    |
| Cart         | 96 / 81.6 px               | 60 / 51 px                | 500    |

The third-party reference preview retained its desktop viewport when a mobile override was requested, so reference mobile sizes were verified against its original responsive CSS classes. The local implementation was directly measured at both 1440px and 375px, with no horizontal page overflow. Font files loaded successfully. [Recorded values](artifacts/typography-headings.json).

Rechecked dark mode, invalid coupon errors, disabled booking navigation, product hover reveal, keyboard focus outlines, and autofocus in the product dialog after the typography changes. Build, typecheck and all 18 tests pass. Cross-browser font rasterization and full pixel equality remain outside the verified scope.

## Updated screenshots

- [Desktop home](artifacts/home-desktop.jpg)
- [Mobile home](artifacts/home-mobile.jpg)
- [Desktop dark admin](artifacts/admin-dark-desktop.jpg)
- [Booking typography](artifacts/booking-typography.jpg)

The temporary local preview servers were stopped after verification. Start the project with `npm run dev` using Node 24. See [README.md](README.md) for account connection and launch steps.

## Convex + Better Auth integration

Connected the separate Glazee development project (`fastidious-sockeye-558`) in the owner’s Convex team. Installed the official Better Auth component, deployed functions with Convex’s TypeScript check enabled, configured the server secret and `SITE_URL`, and generated current API bindings. No secrets are committed.

- Real browser email/password sign-in and cookie-to-Convex JWT exchange: passed. The authenticated admin catalogue loaded from Convex, with working WebSocket subscriptions. Invalid credentials showed a generic error. Sign-out returned to sign-in.
- Imported the 17 reference products into the empty cloud catalogue. Uploaded an actual JPEG through the browser chooser, verified processing into a 264,886-byte WebP, its stored cloud URL, preview, description and save.
- Saved the uploaded product as a draft and confirmed it was absent from the public catalogue. Published it through the editor and opened it in the public shop quick view. The Next.js responsive image endpoint returned 200 with WebP. Archived the test product afterward; 17 reference products remain public.
- Removed the temporary QA administrator’s sessions, credentials and user record; cleared its backend allowlist entry and deleted the local temporary credentials file. Its former token no longer grants admin access. The archived test product is retained, with its image, for recovery.
- New sign-in/recovery pages checked at 320px, 375px, 768px and 1280px with no horizontal page overflow. Desktop artwork hides on narrow layouts. Light and dark themes inspected. The initial viewport override targeted a different tab; this was corrected and mobile verification completed.
- Login error and busy states, disabled fields and buttons, required-field browser validation, disabled recovery-email submission without an email service, and incomplete reset-link error: checked. New password field autofocus checked at 320px. Password entry/submission was exercised through automated HTTP backend tests, without changing a real user’s password through browser automation.
- Keyboard Tab navigation, the visible 3px focus outline, email autofocus on opening/login-view changes, product form autofocus, quick-view focus and Escape restoration: checked. Primary button hover tested; fixed its dark-mode text contrast on the darker hover background.
- Authentication tests cover closed public registration, untrusted origins, operator invitations, wrong and correct passwords, invalid/reused reset tokens, reset-driven session revocation, expired/revoked/mismatched sessions, sanitized account queries, unavailable email recovery, and repeated-guess throttling. Existing CMS and commerce tests also pass.

Recovery email delivery requires optional Resend credentials and a verified sender; actual delivery is **not verified**. Permanent owner activation, production sign-in/hosting, physical-device/cross-browser and screen-reader testing remain unverified. Payments and order fulfillment remain unconnected as described above.

Proof: [Sign-in desktop](artifacts/auth-desktop.jpg), [sign-in mobile](artifacts/auth-mobile.jpg), [mobile dark mode](artifacts/auth-mobile-dark.jpg), [cloud-uploaded product in the public shop](artifacts/convex-live-product.jpg).

## Animation refinement

Added a shared animation layer while preserving the reference typography, artwork, colours and page structure. Motion features load on demand. Section/card reveals run once on entry, leave server-rendered content visible, and cancel immediately if a child receives focus. The hero has crossfading text/backgrounds, gentle artwork movement, explicit play/pause, and pauses on pointer hover, keyboard focus and tab backgrounding. Testimonials crossfade; FAQs animate height while keeping collapsed answers inert and hidden from the accessibility tree. Native dialogs/drawers, form steps, wishlists, cart counts and navigation receive short transitions.

Verification:

- Production build, strict TypeScript and the existing 18 backend/commerce tests passed. The new dependency installation audit reported zero vulnerabilities.
- Checked all ten public/auth route surfaces at 1440px and 375px in dark mode. Home, shop, about, tutorial, policies, booking and the demo admin also passed at 375px and 320px in light mode. No page-level horizontal overflow was found.
- Hero manual controls and pause state, testimonial changes and FAQ expansion/collapse checked. Collapsed FAQ answers report `aria-hidden` and are inert; outgoing crossfade text is hidden from the accessibility tree.
- Search and product-editor autofocus, quick-view quantity autofocus, dialog focus trapping, Escape dismissal and trigger-focus restoration checked. Keyboard focus retained its visible 3px outline. Booking details and checkout shipping-name autofocus remained immediate through step changes.
- Checked missing-image validation in the isolated demo editor, invalid coupon feedback, no search results, disabled booking navigation, disabled quantity decrement, product quick-add reveal and wishlist feedback. Temporary bag/wishlist changes were restored; no live products or bookings were created for this animation QA.
- Desktop and mobile light/dark appearance checked. Browser console inspection on the tested production flow returned no errors or warnings.

Reduced-motion guards were reviewed in both CSS and React, including runtime preference-change cancellation for reveals. The available browser controls do not expose a reduced-motion override, so an actual OS preference change was **not exercised end-to-end**. Physical-device, Safari/Firefox, screen-reader and frame-rate/performance profiling remain unverified. Live administrator sign-in was not repeated for this visual-only change; protected admin dialogs were checked in isolated demo mode.

Proof: [Animated home desktop](artifacts/motion-home-desktop.jpg), [home mobile](artifacts/motion-home-mobile.jpg), [shop desktop](artifacts/motion-shop-desktop.jpg).

## 5 December 2026 — Glazee editorial refresh

Implemented the mauve/floral-white/charcoal/peach direction with an original photo-led hero, SVG nail artwork, CMS-backed merchandising and moodboard, redesigned product cards, and a searchable six-topic tutorial studio. The tutorial reader provides step progress, previous/next controls and a completion state. No competitor assets, fake video controls, discounts, ratings or customer counts were added. Existing Convex and auth code is unchanged.

- First production build and the existing 18 backend/commerce tests passed; final production build/typecheck also passed after refinements.
- Eight route surfaces checked in dark mode at 1440px, 375px and 320px with no page overflow. Light mode and mobile tutorial readers also inspected. Decorative hero orbits are clipped to prevent horizontal scrolling.
- Confirmed tutorial-search autofocus without forced scrolling, case-insensitive search, no-results feedback/reset, application-topic filtering (two guides), guide completion, disabled Previous on the first step, reader-heading focus and visible 3px focus outlines. Escape dismisses readers and restores the trigger.
- Confirmed homepage category filtering, first-click product quick view, quantity autofocus/disabled decrement, add-to-bag, invalid coupon errors and shipping-name autofocus. Temporary cart changes were removed. No live catalogue or booking records were created or edited.
- Interactive reveal containers now fade without translation: cancelling an entrance on focus can no longer shift a target between pointer-down and pointer-up. Noninteractive editorial elements retain subtle movement. Hover/focus quick-view treatment and existing reduced-motion guards are retained.
- Header and footer theme buttons were checked together: both update correctly when either one switches the theme.
- New visual proof: `artifacts/refresh-home-desktop.jpg`, `artifacts/refresh-tutorial-desktop.jpg`, `artifacts/refresh-shop-desktop.jpg`, `artifacts/refresh-tutorial-mobile.jpg`.

Not verified: physical touch devices, Safari/Firefox, screen-reader output, OS reduced-motion preference switching, automated pixel equality and frame-rate profiling. Actual admin login and live file upload were not repeated for this presentation change. Multi-image hover uses the second uploaded image when one exists; the current reference catalogue does not supply a second image for that browser check. Client video playback is not implemented because client-owned tutorial videos were not supplied.


## December 5, 2026 — Tutorial video CMS

Added an admin Tutorials workspace with direct video uploads, upload progress/cancellation, duration inspection, optional covers and English WebVTT captions, transcripts, sorting, draft/publish controls, replacement and recoverable archiving. Refined the public tutorial page with a photographic hero, topic filters, a film library and accessible video dialogs linked to the existing step readers. The backend tables/functions were successfully deployed to the existing Glazee **development** deployment; no production deployment was changed.

Verified:
- `npm test`: 23 tests passed in four files. Tutorial tests cover anonymous/non-admin denial, registered media and MIME checks, metadata validation, draft visibility, publishing, replacement, archive/restore, caption/transcript requirements and client file-size limits.
- `npm run typecheck` and `npm run build` passed using Node.js 24.
- Uploaded an actual two-second H.264 MP4 through the local demo editor. Duration inspection, preview, saving a draft, publishing, IndexedDB persistence across navigation and public playback worked. A missing transcript/caption produced the expected publish error. The QA lesson was archived after verification.
- The player reached readyState 4 with a two-second duration, and Space started playback. The written transcript expanded and the related-guide button opened the correct reader.
- Desktop (1280px) and mobile (375px/320px) layouts showed no page overflow. The 320px editor also had no internal horizontal overflow. Inspected dark-mode editor and player visuals, topic/search empty states, disabled initial Save, focus outlines, title/search/player autofocus, Escape dismissal and focus restoration. Updated the shared focus trap to include summary and native media controls.
- Visual proof: `artifacts/tutorial-video-page.jpg` and `artifacts/tutorial-video-admin.jpg`. The admin screenshot is explicitly labelled as a local QA fixture, not client lesson content.

Not verified: live Convex video/cover/caption upload and byte-range playback; browser caption rendering; network interruption/cancellation during a real remote upload; the broken-video retry UI; physical devices, Safari/Firefox, screen-reader output and pointer-hover interaction. Hover transitions were reviewed in CSS. Local MP4 upload/playback and backend test-harness checks passed, but they do not establish live storage behavior.

Automatic approval review rejected the proposed live smoke test because it would create a temporary privileged Better Auth account and publish QA media on the shared development deployment, even with cleanup. Neither rejected command ran: no live QA account, upload or tutorial was created. That test requires explicit user approval. Owner admin provisioning remains the setup described in README section 4.


## December 8, 2026 — Media Library and R2 integration

Audited the existing Next.js 16 App Router, Convex schema, Better Auth admin guard, product/tutorial uploads, hardcoded hero images and current admin conventions. Added an additive `media` table with indexed status/category/key/checksum and full-text search; a Next server R2 adapter and upload/publish routes; a responsive `/admin/media` management screen; and a published-image picker in the product editor. Existing Convex image and tutorial flows remain available. Added R2 setup, architecture, admin and migration documentation. No R2 credentials were available. The additive Convex functions were synced to the existing development deployment; no production deployment or migration was run.

Validation: Node.js 24; `npm test` passed 28 tests across five files, including media authorization, file-limit validation, secret-gated completion and publishing, search/pagination, product/homepage reuse and reference protection. `npm run typecheck` and `npm run build` passed. The R2 SDK and Sharp were installed from npm; `npm audit` reported zero vulnerabilities at installation. The production build includes `/admin/media` and `/api/media/[operation]`. The local production preview returned HTTP 503 with a clear `R2 media storage is not configured yet` message when no R2 credentials were present.

Unverified: live R2 upload, CORS, private preview, WebP output quality, actual CDN response/range requests, upload interruption, mobile/dark/hover UI in a browser, keyboard navigation, focus/autofocus and physical-device behavior. CSS includes responsive layouts, theme tokens, hover and visible focus, and the shared modal focuses its first input, but these require visual/browser QA after R2 configuration. No LCP/CLS/INP baseline or after measurement was made. The architecture document lists absent CMS modules and operational cleanup work; this is an infrastructure and initial Media Library milestone, not the full 25-section brief.
