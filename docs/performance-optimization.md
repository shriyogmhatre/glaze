# Media performance

The R2 pipeline retains originals privately and generates at most three WebP variants (480/960/1600px, quality 78/83/85) without upscaling. Sharp applies EXIF orientation and strips incidental metadata on output. The thumbnail is used for admin cards; public product images use the largest available variant through Next Image, which can deliver a smaller responsive result. Below-fold images should remain lazy; the existing homepage hero is prioritized.

For a representative mobile test, use Chrome Lighthouse or WebPageTest before and after configuration on the same deployment, device profile and network. Record LCP, CLS, INP, transferred image bytes, request count and video range behavior. Targets are LCP ≤2.5s, CLS ≤0.1 and INP ≤200ms, but none is claimed as measured here. R2 has no live credentials in this workspace, so there is no honest before/after CDN measurement.

At larger library sizes, replace `media.overview`'s full metadata scan with aggregate counters; add indexed status/category queries for heavily used filters; paginate the product picker; avoid opening many signed private thumbnails at once. Cloudflare Image Transformations remain optional. Native HTML5 video uses `preload=metadata` and `playsInline`; export H.264 MP4 around 720p for broad playback and modest data use.
