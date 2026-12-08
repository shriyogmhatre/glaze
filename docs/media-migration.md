# Media migration and rollback

Current sources are checked-in `/public/images` files, Convex File Storage attachments on products/categories/posts/tutorials, and inline visual artwork. Existing content remains valid. New product images may use `mediaId`; old URLs and Convex storage IDs are preserved. There is no destructive schema migration or automatic bulk copy.

For a gradual migration, inventory image references in the admin dashboard and source tree, upload each approved original once to the Media Library, verify its variant, title, alt text and public URL, then replace one product image reference at a time through its editor. Compare the storefront image, mobile crop and product association before moving to the next item. Keep originals and old storage records. If a replacement is wrong, restore the previous URL/storage reference from a database backup or edit the product back to its prior image; do not delete either object during rollout.

A future bulk migration tool should default to dry-run, use a checksum manifest to deduplicate, record each old reference and new media ID, paginate Convex reads, report per-item failures and support idempotent resume. This repository does not run such a script yet. Homepage hero, category art, posts and tutorial clips are not migrated by the current product picker.
