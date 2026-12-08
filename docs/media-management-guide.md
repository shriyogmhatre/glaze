# Media Library admin guide

Open **Studio console → Media Library**. Select an upload category, then choose one or more JPEG, PNG, WebP, MP4 or WebM files. Images may be up to 10 MB and videos up to 30 MB. The library uploads up to three files at once, shows each file's progress and processes images into small WebP copies. An uploaded item starts as a private draft. A failed item can be retried; cancellation stops the active browser upload.

Open a card to preview it and edit its title, image alt text, description, category and comma-separated tags. Save details before publishing. **Publish** copies optimized files to the public bucket and makes the record visible through the public media query. **Unpublish** hides the record from new queries; cached public URLs may still work. **Archive** hides the item; **Restore draft** returns it to draft status.

The homepage hero text and image can be changed under **Store settings → Homepage hero**. Choose a published library image and save settings; **Use original image** restores the checked-in photo. The product image editor has **Choose from Media Library**. Select an existing published image, adjust its image description, and save the product. A single media file can be referenced by multiple products. The product editor still supports its previous direct Convex image upload for existing workflows.

The overview counts are estimates from saved metadata. Search finds title, filename, description and tags, up to 48 results. Category, media type and status filters apply to the paginated list. The library is configured only when the required R2 server variables and Convex variables are set. A clear configuration error appears otherwise.

If upload fails, confirm the file limit and format, browser connectivity, R2 CORS, both bucket names and the token's bucket scope. If image processing fails, export a standard JPEG/PNG/WebP and retry. A missing preview usually means private-bucket GET permission or an expired signed URL; reopen the card. See `cloudflare-r2-setup.md` for setup.
