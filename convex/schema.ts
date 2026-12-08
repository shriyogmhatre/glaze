import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const image = v.object({
  url: v.string(),
  storageId: v.optional(v.id("_storage")),
  mediaId: v.optional(v.id("media")),
  alt: v.string(),
});
export const productFields = {
  name: v.string(),
  slug: v.string(),
  description: v.string(),
  category: v.string(),
  price: v.number(),
  stock: v.number(),
  status: v.union(
    v.literal("active"),
    v.literal("draft"),
    v.literal("archived"),
  ),
  featured: v.boolean(),
  tag: v.optional(v.string()),
  colors: v.array(v.string()),
  images: v.array(image),
};
export const tutorialFields = {
  title: v.string(),
  summary: v.string(),
  topic: v.union(
    v.literal("Prep & fit"),
    v.literal("Application"),
    v.literal("Aftercare"),
  ),
  relatedGuideId: v.string(),
  transcript: v.string(),
  order: v.number(),
  status: v.union(
    v.literal("draft"),
    v.literal("published"),
    v.literal("archived"),
  ),
  videoStorageId: v.id("_storage"),
  videoName: v.string(),
  duration: v.number(),
  posterStorageId: v.optional(v.id("_storage")),
  captionsStorageId: v.optional(v.id("_storage")),
};
export default defineSchema({
  media: defineTable({
    key: v.string(),
    fileName: v.string(),
    title: v.string(),
    alt: v.string(),
    description: v.string(),
    kind: v.union(v.literal("image"), v.literal("video")),
    category: v.union(
      v.literal("Gallery"),
      v.literal("Services"),
      v.literal("Banners"),
      v.literal("Products"),
      v.literal("Videos"),
      v.literal("Collections"),
      v.literal("General"),
    ),
    tags: v.array(v.string()),
    searchText: v.string(),
    contentType: v.string(),
    size: v.number(),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    variants: v.array(
      v.object({
        key: v.string(),
        width: v.number(),
        height: v.number(),
        size: v.number(),
        contentType: v.string(),
      }),
    ),
    checksum: v.string(),
    status: v.union(
      v.literal("uploading"),
      v.literal("draft"),
      v.literal("published"),
      v.literal("archived"),
      v.literal("failed"),
    ),
    owner: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
    publishedAt: v.optional(v.number()),
    sessionExpiresAt: v.number(),
    version: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_category_status", ["category", "status"])
    .index("by_key", ["key"])
    .index("by_checksum", ["checksum"])
    .searchIndex("search_content", {
      searchField: "searchText",
      filterFields: ["status", "category", "kind"],
    }),
  tutorials: defineTable(tutorialFields).index("by_status", ["status"]),
  tutorialUploads: defineTable({
    storageId: v.id("_storage"),
    kind: v.union(v.literal("video"), v.literal("captions")),
    owner: v.string(),
  }).index("by_storage", ["storageId"]),
  products: defineTable(productFields)
    .index("by_status", ["status"])
    .index("by_slug", ["slug"]),
  categories: defineTable({
    name: v.string(),
    subtitle: v.string(),
    image: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
  }).index("by_name", ["name"]),
  posts: defineTable({
    name: v.string(),
    handle: v.string(),
    caption: v.string(),
    image: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
  }),
  offers: defineTable({
    code: v.string(),
    percent: v.number(),
    expires: v.string(),
    active: v.boolean(),
  }).index("by_code", ["code"]),
  bookings: defineTable({
    date: v.string(),
    time: v.string(),
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    notes: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("cancelled"),
    ),
  })
    .index("by_slot", ["date", "time"])
    .index("by_email", ["email"]),
  uploads: defineTable({
    storageId: v.id("_storage"),
    owner: v.string(),
  }).index("by_storage", ["storageId"]),
  settings: defineTable({
    key: v.literal("store"),
    announcement: v.string(),
    acceptingBookings: v.boolean(),
    heroTitle: v.optional(v.string()),
    heroAccent: v.optional(v.string()),
    heroTail: v.optional(v.string()),
    heroDescription: v.optional(v.string()),
    heroMediaId: v.optional(v.id("media")),
  }).index("by_key", ["key"]),
  subscribers: defineTable({ email: v.string() }).index("by_email", ["email"]),
});
