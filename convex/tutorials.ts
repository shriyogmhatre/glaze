import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { tutorialFields } from "./schema";
import { assertText, requireAdmin } from "./permissions";
import {
  MAX_CAPTION_BYTES,
  MAX_VIDEO_BYTES,
  VIDEO_TYPES,
} from "../lib/tutorial-media";
import { MAX_IMAGE_BYTES, IMAGE_TYPES } from "../lib/commerce";
import { guides } from "../lib/tutorials";
const kind = v.union(v.literal("video"), v.literal("captions"));
async function checkMedia(
  ctx: QueryCtx | MutationCtx,
  storageId: Id<"_storage">,
  expected: "video" | "captions",
) {
  const row = await ctx.db
    .query("tutorialUploads")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId))
    .unique();
  const meta = await ctx.db.system.get(storageId);
  if (!row || row.kind !== expected || !validMedia(meta, expected))
    throw new ConvexError(
      "This upload is unavailable or invalid. Upload the file again.",
    );
}
function validMedia(
  meta: { size: number; contentType?: string } | null,
  expected: "video" | "captions",
) {
  return (
    meta &&
    meta.size > 0 &&
    meta.size <= (expected === "video" ? MAX_VIDEO_BYTES : MAX_CAPTION_BYTES) &&
    (expected === "video"
      ? VIDEO_TYPES.includes(meta.contentType ?? "")
      : meta.contentType === "text/vtt")
  );
}
async function hydrate(ctx: QueryCtx, row: Doc<"tutorials">) {
  const { _id, _creationTime: _created, ...fields } = row;
  return {
    ...fields,
    id: _id,
    videoUrl: (await ctx.storage.getUrl(row.videoStorageId)) ?? "",
    posterUrl: row.posterStorageId
      ? ((await ctx.storage.getUrl(row.posterStorageId)) ?? undefined)
      : undefined,
    captionsUrl: row.captionsStorageId
      ? ((await ctx.storage.getUrl(row.captionsStorageId)) ?? undefined)
      : undefined,
  };
}
export const list = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("tutorials")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();
    return Promise.all(
      rows
        .sort((a, b) => a.order - b.order || a._creationTime - b._creationTime)
        .map((row) => hydrate(ctx, row)),
    );
  },
});
export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return Promise.all(
      (await ctx.db.query("tutorials").collect())
        .sort((a, b) => a.order - b.order || b._creationTime - a._creationTime)
        .map((row) => hydrate(ctx, row)),
    );
  },
});
export const uploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return ctx.storage.generateUploadUrl();
  },
});
export const registerMedia = mutation({
  args: { storageId: v.id("_storage"), kind },
  handler: async (ctx, args) => {
    const owner = await requireAdmin(ctx);
    if (!validMedia(await ctx.db.system.get(args.storageId), args.kind))
      throw new ConvexError(
        args.kind === "video"
          ? "Choose an MP4 or WebM video up to 100 MB."
          : "Choose a WebVTT caption file up to 1 MB.",
      );
    const existing = await ctx.db
      .query("tutorialUploads")
      .withIndex("by_storage", (q) => q.eq("storageId", args.storageId))
      .unique();
    if (existing && existing.kind !== args.kind)
      throw new ConvexError("Upload type does not match.");
    if (!existing) await ctx.db.insert("tutorialUploads", { ...args, owner });
    return (await ctx.storage.getUrl(args.storageId))!;
  },
});
export const save = mutation({
  args: {
    id: v.optional(v.id("tutorials")),
    tutorial: v.object(tutorialFields),
  },
  handler: async (ctx, { id, tutorial }) => {
    await requireAdmin(ctx);
    assertText(tutorial.title, "Title", 100);
    assertText(tutorial.summary, "Summary", 400);
    assertText(tutorial.videoName, "Video name", 250);
    if (tutorial.transcript.length > 30000)
      throw new ConvexError("Transcript must be at most 30,000 characters.");
    if (!guides.some((g) => g.id === tutorial.relatedGuideId))
      throw new ConvexError("Choose a related written guide.");
    if (
      !Number.isInteger(tutorial.order) ||
      tutorial.order < 0 ||
      tutorial.order > 9999 ||
      !Number.isFinite(tutorial.duration) ||
      tutorial.duration <= 0
    )
      throw new ConvexError("Enter a valid display order and video duration.");
    if (
      tutorial.status === "published" &&
      tutorial.transcript.trim().length < 20 &&
      !tutorial.captionsStorageId
    )
      throw new ConvexError(
        "Add captions or a written transcript before publishing.",
      );
    await checkMedia(ctx, tutorial.videoStorageId, "video");
    if (tutorial.captionsStorageId)
      await checkMedia(ctx, tutorial.captionsStorageId, "captions");
    if (tutorial.posterStorageId) {
      const posterId = tutorial.posterStorageId;
      const upload = await ctx.db
        .query("uploads")
        .withIndex("by_storage", (q) => q.eq("storageId", posterId))
        .unique();
      const meta = await ctx.db.system.get(posterId);
      if (
        !upload ||
        !meta ||
        meta.size > MAX_IMAGE_BYTES ||
        !IMAGE_TYPES.includes(meta.contentType ?? "")
      )
        throw new ConvexError("Upload a valid cover image up to 5 MB.");
    }
    if (id) {
      if (!(await ctx.db.get(id)))
        throw new ConvexError("This tutorial no longer exists.");
      await ctx.db.replace(id, tutorial);
      return id;
    }
    return ctx.db.insert("tutorials", tutorial);
  },
});
export const setStatus = mutation({
  args: {
    id: v.id("tutorials"),
    status: v.union(v.literal("archived"), v.literal("draft")),
  },
  handler: async (ctx, { id, status }) => {
    await requireAdmin(ctx);
    if (!(await ctx.db.get(id)))
      throw new ConvexError("This tutorial no longer exists.");
    await ctx.db.patch(id, { status });
  },
});
