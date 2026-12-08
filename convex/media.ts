import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./permissions";
const categories = [
  "Gallery",
  "Services",
  "Banners",
  "Products",
  "Videos",
  "Collections",
  "General",
] as const;
export const category = v.union(...categories.map((c) => v.literal(c)));
const variant = v.object({
  key: v.string(),
  width: v.number(),
  height: v.number(),
  size: v.number(),
  contentType: v.string(),
});
const max = (kind: "image" | "video") =>
  kind === "image" ? 10 * 1024 * 1024 : 30 * 1024 * 1024;
const types = {
  image: ["image/jpeg", "image/png", "image/webp"],
  video: ["video/mp4", "video/webm"],
};
function checkSecret(secret: string) {
  if (!process.env.MEDIA_API_SECRET || secret !== process.env.MEDIA_API_SECRET)
    throw new ConvexError("Media service unavailable.");
}
function validateText(text: string, max: number) {
  return text.trim().length > 0 && text.length <= max;
}
export const begin = mutation({
  args: {
    fileName: v.string(),
    contentType: v.string(),
    size: v.number(),
    kind: v.union(v.literal("image"), v.literal("video")),
    category,
  },
  handler: async (ctx, args) => {
    const owner = await requireAdmin(ctx);
    if (
      !validateText(args.fileName, 250) ||
      !types[args.kind].includes(args.contentType) ||
      !Number.isInteger(args.size) ||
      args.size < 1 ||
      args.size > max(args.kind)
    )
      throw new ConvexError("Choose a supported file within the upload limit.");
    const key = `media/${crypto.randomUUID()}/original`;
    const now = Date.now();
    const id = await ctx.db.insert("media", {
      ...args,
      key,
      title: args.fileName.replace(/\.[^.]+$/, "").slice(0, 120),
      alt: "",
      description: "",
      tags: [],
      searchText: args.fileName,
      variants: [],
      checksum: "",
      status: "uploading",
      owner,
      createdAt: now,
      updatedAt: now,
      sessionExpiresAt: now + 15 * 60_000,
      version: 1,
    });
    return { id, key, expiresAt: now + 15 * 60_000 };
  },
});
export const session = query({
  args: { id: v.id("media") },
  handler: async (ctx, { id }) => {
    const owner = await requireAdmin(ctx);
    const row = await ctx.db.get(id);
    if (!row || row.owner !== owner)
      throw new ConvexError("Media upload not found.");
    return row;
  },
});
export const complete = mutation({
  args: {
    id: v.id("media"),
    secret: v.string(),
    checksum: v.string(),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    variants: v.array(variant),
  },
  handler: async (ctx, args) => {
    const owner = await requireAdmin(ctx);
    checkSecret(args.secret);
    const row = await ctx.db.get(args.id);
    if (!row || row.owner !== owner) throw new ConvexError("Upload not found.");
    if (row.status === "draft" && row.checksum === args.checksum)
      return args.id;
    if (row.status !== "uploading" || row.sessionExpiresAt < Date.now())
      throw new ConvexError("Upload session expired.");
    if (
      !/^[a-f0-9]{64}$/.test(args.checksum) ||
      (row.kind === "image" &&
        (args.variants.length < 1 || !args.width || !args.height))
    )
      throw new ConvexError("Media verification incomplete.");
    await ctx.db.patch(args.id, {
      status: "draft",
      checksum: args.checksum,
      width: args.width,
      height: args.height,
      variants: args.variants,
      updatedAt: Date.now(),
      version: row.version + 1,
    });
    return args.id;
  },
});
export const markPublished = mutation({
  args: { id: v.id("media"), secret: v.string(), expectedVersion: v.number() },
  handler: async (ctx, { id, secret, expectedVersion }) => {
    await requireAdmin(ctx);
    checkSecret(secret);
    const row = await ctx.db.get(id);
    if (!row) throw new ConvexError("Media not found.");
    if (row.status === "published") return id;
    if (row.status !== "draft" || row.version !== expectedVersion)
      throw new ConvexError("Media changed. Refresh and retry.");
    if (row.kind === "image" && !row.alt.trim())
      throw new ConvexError("Add image alt text before publishing.");
    await ctx.db.patch(id, {
      status: "published",
      publishedAt: Date.now(),
      updatedAt: Date.now(),
      version: row.version + 1,
    });
    return id;
  },
});
export const update = mutation({
  args: {
    id: v.id("media"),
    title: v.string(),
    alt: v.string(),
    description: v.string(),
    category,
    tags: v.array(v.string()),
  },
  handler: async (ctx, { id, ...value }) => {
    await requireAdmin(ctx);
    const row = await ctx.db.get(id);
    if (!row) throw new ConvexError("Media not found.");
    if (
      !validateText(value.title, 120) ||
      value.alt.length > 200 ||
      value.description.length > 2000 ||
      value.tags.length > 12 ||
      value.tags.some((t) => t.length > 35) ||
      (row.kind === "image" && !validateText(value.alt, 200))
    )
      throw new ConvexError(
        "Check the media title, description, tags and image alt text.",
      );
    const searchText =
      `${value.title} ${row.fileName} ${value.description} ${value.tags.join(" ")}`.slice(
        0,
        4000,
      );
    await ctx.db.patch(id, {
      ...value,
      searchText,
      updatedAt: Date.now(),
      version: row.version + 1,
    });
  },
});
export const setStatus = mutation({
  args: {
    id: v.id("media"),
    status: v.union(v.literal("draft"), v.literal("archived")),
  },
  handler: async (ctx, { id, status }) => {
    await requireAdmin(ctx);
    const row = await ctx.db.get(id);
    if (!row || row.status === "uploading")
      throw new ConvexError("Media not available.");
    if (row.status === "published") {
      const products = await ctx.db.query("products").collect();
      if (
        products.some(
          (product) =>
            product.status === "active" &&
            product.images.some((image) => image.mediaId === id),
        )
      )
        throw new ConvexError(
          "This image is used by a published product. Remove the product reference first.",
        );
      const settings = await ctx.db
        .query("settings")
        .withIndex("by_key", (q) => q.eq("key", "store"))
        .unique();
      if (settings?.heroMediaId === id)
        throw new ConvexError(
          "This image is used by the homepage. Choose another hero image first.",
        );
    }
    await ctx.db.patch(id, {
      status,
      updatedAt: Date.now(),
      version: row.version + 1,
    });
  },
});
export const list = query({
  args: {
    paginationOpts: v.object({
      numItems: v.number(),
      cursor: v.union(v.string(), v.null()),
    }),
    status: v.optional(v.string()),
    kind: v.optional(v.string()),
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const count = Math.max(
      1,
      Math.min(48, Math.floor(args.paginationOpts.numItems)),
    );
    return ctx.db
      .query("media")
      .filter((q) =>
        q.and(
          args.status ? q.eq(q.field("status"), args.status) : q.eq(1, 1),
          args.kind ? q.eq(q.field("kind"), args.kind) : q.eq(1, 1),
          args.category ? q.eq(q.field("category"), args.category) : q.eq(1, 1),
        ),
      )
      .order("desc")
      .paginate({ numItems: count, cursor: args.paginationOpts.cursor });
  },
});
export const search = query({
  args: { text: v.string() },
  handler: async (ctx, { text }) => {
    await requireAdmin(ctx);
    if (!text.trim()) return [];
    return ctx.db
      .query("media")
      .withSearchIndex("search_content", (q) =>
        q.search("searchText", text.trim().slice(0, 100)),
      )
      .take(48);
  },
});
export const published = query({
  args: { category: v.optional(v.string()), limit: v.optional(v.number()) },
  handler: async (ctx, { category, limit }) => {
    const rows = await ctx.db
      .query("media")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .order("desc")
      .take(Math.min(48, Math.max(1, limit ?? 12)));
    return rows
      .filter((row) => !category || row.category === category)
      .map((row) => ({
        id: row._id,
        title: row.title,
        alt: row.alt,
        kind: row.kind,
        category: row.category,
        width: row.width,
        height: row.height,
        variants: row.variants,
        key: row.key,
        contentType: row.contentType,
        url: process.env.R2_PUBLIC_BASE_URL
          ? `${process.env.R2_PUBLIC_BASE_URL.replace(/\/$/, "")}/${row.kind === "image" ? (row.variants.at(-1)?.key ?? row.key) : row.key}`
          : "",
        thumbnailUrl:
          process.env.R2_PUBLIC_BASE_URL &&
          row.kind === "image" &&
          row.variants[0]
            ? `${process.env.R2_PUBLIC_BASE_URL.replace(/\/$/, "")}/${row.variants[0].key}`
            : "",
      }));
  },
});
export const overview = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("media").collect();
    return {
      total: rows.length,
      images: rows.filter((r) => r.kind === "image").length,
      videos: rows.filter((r) => r.kind === "video").length,
      published: rows.filter((r) => r.status === "published").length,
      drafts: rows.filter((r) => r.status === "draft").length,
      archived: rows.filter((r) => r.status === "archived").length,
      failed: rows.filter((r) => r.status === "failed").length,
      bytes: rows.reduce(
        (sum, r) => sum + r.size + r.variants.reduce((n, v) => n + v.size, 0),
        0,
      ),
    };
  },
});
