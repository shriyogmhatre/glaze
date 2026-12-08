import { v, ConvexError } from "convex/values";
import { query, mutation } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { seed } from "../lib/seed";
import { validOffer } from "../lib/commerce";

export async function hydrateProduct(ctx: QueryCtx, product: Doc<"products">) {
  return {
    ...product,
    id: product._id,
    images: await Promise.all(
      product.images.map(async (image) => ({
        ...image,
        url: image.mediaId
          ? await mediaImageUrl(ctx, image.mediaId)
          : image.storageId
            ? ((await ctx.storage.getUrl(image.storageId)) ?? "")
            : image.url,
      })),
    ),
  };
}
async function mediaImageUrl(
  ctx: QueryCtx,
  id: import("./_generated/dataModel").Id<"media">,
) {
  const media = await ctx.db.get(id);
  if (!media || media.status !== "published" || !media.variants.length)
    return "";
  const base = process.env.R2_PUBLIC_BASE_URL;
  return base ? `${base.replace(/\/$/, "")}/${media.variants.at(-1)!.key}` : "";
}
export async function getCatalog(ctx: QueryCtx, all = false) {
  const products = all
    ? await ctx.db.query("products").collect()
    : await ctx.db
        .query("products")
        .withIndex("by_status", (q) => q.eq("status", "active"))
        .collect();
  const categories = await ctx.db.query("categories").collect();
  const posts = await ctx.db.query("posts").collect();
  const settings = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "store"))
    .unique();
  return {
    products: await Promise.all(products.map((p) => hydrateProduct(ctx, p))),
    categories: await Promise.all(
      categories.map(async (c) => ({
        ...c,
        id: c._id,
        image: c.imageStorageId
          ? ((await ctx.storage.getUrl(c.imageStorageId)) ?? "")
          : c.image,
      })),
    ),
    posts: await Promise.all(
      posts.map(async (p) => ({
        ...p,
        id: p._id,
        image: p.imageStorageId
          ? ((await ctx.storage.getUrl(p.imageStorageId)) ?? "")
          : p.image,
      })),
    ),
    settings: settings
      ? {
          announcement: settings.announcement,
          acceptingBookings: settings.acceptingBookings,
          heroTitle: settings.heroTitle,
          heroAccent: settings.heroAccent,
          heroTail: settings.heroTail,
          heroDescription: settings.heroDescription,
          heroMediaId: settings.heroMediaId,
          heroMediaUrl: settings.heroMediaId
            ? await mediaImageUrl(ctx, settings.heroMediaId)
            : undefined,
        }
      : seed.settings,
  };
}
export const list = query({ args: {}, handler: (ctx) => getCatalog(ctx) });
export const offer = query({
  args: { code: v.string(), today: v.string() },
  handler: async (ctx, { code }) => {
    if (code.length > 40) return null;
    const offer = await ctx.db
      .query("offers")
      .withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase()))
      .unique();
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    return offer && validOffer({ ...offer, id: offer._id }, today)
      ? { code: offer.code, percent: offer.percent }
      : null;
  },
});
export const subscribe = mutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    email = email.trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new ConvexError("Enter a valid email address.");
    if (
      !(await ctx.db
        .query("subscribers")
        .withIndex("by_email", (q) => q.eq("email", email))
        .unique())
    )
      await ctx.db.insert("subscribers", { email });
    return true;
  },
});
