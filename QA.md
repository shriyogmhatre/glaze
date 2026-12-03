# Glazee verification record

Verified locally on 3 December 2026 using Node.js 24 and the optimized Next.js build.

## Automated checks

- `npm run build`: passed; all eight application routes prerender successfully.
- Strict TypeScript, including unused-local and unused-parameter checks: passed as part of the production build.
- `npm test`: 12 tests passed in two files.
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

- Actual Clerk sign-in, real Convex WebSocket subscriptions and uploads to the client's cloud storage: accounts were intentionally left unconnected. Convex logic was exercised with the in-memory backend harness.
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

Rechecked dark mode, invalid coupon errors, disabled booking navigation, product hover reveal, keyboard focus outlines, and autofocus in the product dialog after the typography changes. Build, typecheck and all 12 tests pass. Cross-browser font rasterization and full pixel equality remain outside the verified scope.

## Updated screenshots

- [Desktop home](artifacts/home-desktop.jpg)
- [Mobile home](artifacts/home-mobile.jpg)
- [Desktop dark admin](artifacts/admin-dark-desktop.jpg)
- [Booking typography](artifacts/booking-typography.jpg)

The temporary local preview servers were stopped after verification. Start the project with `npm run dev` using Node 24. See [README.md](README.md) for account connection and launch steps.
