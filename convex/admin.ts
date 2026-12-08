import { v, ConvexError } from "convex/values";
import { query, mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { productFields } from "./schema";
import { getCatalog } from "./catalog";
import { requireAdmin, isAdmin, assertText } from "./permissions";
import { seed } from "../lib/seed";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "../lib/commerce";

async function checkImage(
  ctx: MutationCtx,
  storageId?: Id<"_storage">,
  url = "",
  mediaId?: Id<"media">,
) {
  if (mediaId) {
    const media = await ctx.db.get(mediaId);
    if (
      !media ||
      media.kind !== "image" ||
      media.status !== "published" ||
      !media.variants.length
    )
      throw new ConvexError("Choose a published image from the media library.");
    return;
  }
  if (!storageId) {
    if (!/^\/images\/[a-z-]+\.jpg$/.test(url))
      throw new ConvexError("Upload an image from your device.");
    return;
  }
  const upload = await ctx.db
    .query("uploads")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId))
    .unique();
  const metadata = await ctx.db.system.get(storageId);
  if (
    !upload ||
    !metadata ||
    metadata.size > MAX_IMAGE_BYTES ||
    !IMAGE_TYPES.includes(metadata.contentType ?? "")
  )
    throw new ConvexError(
      "This image is unavailable or invalid. Upload it again.",
    );
}
export const dashboard = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdmin(ctx))) return null;
    return {
      ...(await getCatalog(ctx, true)),
      offers: (await ctx.db.query("offers").collect()).map((o) => ({
        ...o,
        id: o._id,
      })),
      bookings: (await ctx.db.query("bookings").collect()).map((b) => ({
        ...b,
        id: b._id,
      })),
    };
  },
});
export const uploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return ctx.storage.generateUploadUrl();
  },
});
export const registerImage = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    const owner = await requireAdmin(ctx);
    const metadata = await ctx.db.system.get(storageId);
    if (
      !metadata ||
      metadata.size > MAX_IMAGE_BYTES ||
      !IMAGE_TYPES.includes(metadata.contentType ?? "")
    )
      throw new ConvexError(
        "Only JPEG, PNG, WebP and AVIF images up to 5 MB are accepted.",
      );
    if (
      !(await ctx.db
        .query("uploads")
        .withIndex("by_storage", (q) => q.eq("storageId", storageId))
        .unique())
    )
      await ctx.db.insert("uploads", { owner, storageId });
    return await ctx.storage.getUrl(storageId);
  },
});
export const saveProduct = mutation({
  args: { id: v.optional(v.id("products")), product: v.object(productFields) },
  handler: async (ctx, { id, product }) => {
    await requireAdmin(ctx);
    assertText(product.name, "Name", 120);
    assertText(product.description, "Description", 4000);
    if (
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug) ||
      product.slug.length > 160
    )
      throw new ConvexError("Choose a valid product slug.");
    const duplicate = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", product.slug))
      .unique();
    if (duplicate && duplicate._id !== id)
      throw new ConvexError("A product with this slug already exists.");
    if (
      !Number.isInteger(product.price) ||
      product.price < 1 ||
      product.price > 1000000 ||
      !Number.isInteger(product.stock) ||
      product.stock < 0 ||
      product.stock > 100000
    )
      throw new ConvexError("Enter a valid whole-rupee price and stock count.");
    if (
      !(await ctx.db
        .query("categories")
        .withIndex("by_name", (q) => q.eq("name", product.category))
        .unique())
    )
      throw new ConvexError("Choose an existing category.");
    if (!product.images.length || product.images.length > 6)
      throw new ConvexError("Add between one and six product images.");
    if (
      product.colors.length > 3 ||
      product.colors.some((c) => !/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(c))
    )
      throw new ConvexError("Invalid product colours.");
    for (const image of product.images) {
      assertText(image.alt, "Image description", 200);
      await checkImage(ctx, image.storageId, image.url, image.mediaId);
    }
    if (id) {
      if (!(await ctx.db.get(id)))
        throw new ConvexError("This product no longer exists.");
      await ctx.db.patch(id, product);
      return id;
    }
    return ctx.db.insert("products", product);
  },
});
export const archiveProduct = mutation({
  args: { id: v.id("products") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    await ctx.db.patch(id, { status: "archived", featured: false });
  },
});
export const saveCategory = mutation({
  args: {
    id: v.optional(v.id("categories")),
    name: v.string(),
    subtitle: v.string(),
    image: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, { id, ...value }) => {
    await requireAdmin(ctx);
    assertText(value.name, "Category", 80);
    assertText(value.subtitle, "Subtitle", 120);
    await checkImage(ctx, value.imageStorageId, value.image);
    const old = id ? await ctx.db.get(id) : null;
    const duplicate = await ctx.db
      .query("categories")
      .withIndex("by_name", (q) => q.eq("name", value.name))
      .unique();
    if (duplicate && duplicate._id !== id)
      throw new ConvexError("This category already exists.");
    if (id && old) {
      await ctx.db.patch(id, value);
      if (old.name !== value.name)
        for (const product of await ctx.db.query("products").collect())
          if (product.category === old.name)
            await ctx.db.patch(product._id, { category: value.name });
    } else await ctx.db.insert("categories", value);
  },
});
export const savePost = mutation({
  args: {
    id: v.optional(v.id("posts")),
    name: v.string(),
    handle: v.string(),
    caption: v.string(),
    image: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, { id, ...value }) => {
    await requireAdmin(ctx);
    assertText(value.name, "Name", 100);
    assertText(value.handle, "Handle", 100);
    assertText(value.caption, "Caption", 200);
    await checkImage(ctx, value.imageStorageId, value.image);
    if (id) await ctx.db.patch(id, value);
    else await ctx.db.insert("posts", value);
  },
});
export const saveOffer = mutation({
  args: {
    id: v.optional(v.id("offers")),
    code: v.string(),
    percent: v.number(),
    expires: v.string(),
    active: v.boolean(),
  },
  handler: async (ctx, { id, ...value }) => {
    await requireAdmin(ctx);
    value.code = value.code.trim().toUpperCase();
    if (
      !/^[A-Z0-9]{3,30}$/.test(value.code) ||
      !Number.isInteger(value.percent) ||
      value.percent < 1 ||
      value.percent > 100 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value.expires) ||
      Number.isNaN(Date.parse(value.expires))
    )
      throw new ConvexError("Enter a valid code, percentage, and expiry date.");
    const duplicate = await ctx.db
      .query("offers")
      .withIndex("by_code", (q) => q.eq("code", value.code))
      .unique();
    if (duplicate && duplicate._id !== id)
      throw new ConvexError("This offer code already exists.");
    if (id) await ctx.db.patch(id, value);
    else await ctx.db.insert("offers", value);
  },
});
export const saveSettings = mutation({
  args: {
    announcement: v.string(),
    acceptingBookings: v.boolean(),
    heroTitle: v.optional(v.string()),
    heroAccent: v.optional(v.string()),
    heroTail: v.optional(v.string()),
    heroDescription: v.optional(v.string()),
    heroMediaId: v.optional(v.id("media")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    assertText(args.announcement, "Announcement", 240);
    for (const [label, text] of [
      ["Hero title", args.heroTitle],
      ["Hero accent", args.heroAccent],
      ["Hero ending", args.heroTail],
      ["Hero description", args.heroDescription],
    ] as const)
      if (text !== undefined)
        assertText(text, label, label === "Hero description" ? 300 : 80);
    if (args.heroMediaId) {
      const media = await ctx.db.get(args.heroMediaId);
      if (!media || media.kind !== "image" || media.status !== "published")
        throw new ConvexError(
          "Choose a published hero image from the Media Library.",
        );
    }
    const settings = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "store"))
      .unique();
    if (settings) await ctx.db.patch(settings._id, args);
    else await ctx.db.insert("settings", { key: "store", ...args });
  },
});
export const seedCatalog = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    if (
      (await ctx.db.query("products").take(1)).length ||
      (await ctx.db.query("categories").take(1)).length
    )
      throw new ConvexError(
        "Sample content can only be added to an empty catalogue.",
      );
    for (const { id: _id, ...product } of seed.products)
      await ctx.db.insert("products", {
        ...product,
        images: product.images.map(({ url, alt }) => ({ url, alt })),
      });
    for (const { id: _id, ...category } of seed.categories)
      await ctx.db.insert("categories", category);
    for (const { id: _id, ...post } of seed.posts)
      await ctx.db.insert("posts", post);
    for (const { id: _id, ...offer } of seed.offers) {
      const existing = await ctx.db
        .query("offers")
        .withIndex("by_code", (q) => q.eq("code", offer.code))
        .unique();
      if (!existing) await ctx.db.insert("offers", offer);
    }
  },
});
