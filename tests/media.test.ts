import { beforeEach, describe, expect, it, vi } from "vitest";
import { backend as app, testSession } from "./backend";
import { seed } from "../lib/seed";
const { api } = app;
beforeEach(() => {
  vi.stubEnv("ADMIN_SUBJECTS", "");
  vi.stubEnv("MEDIA_API_SECRET", "local-test-secret-32-characters-long");
});
const details = {
  fileName: "pink-nails.jpg",
  contentType: "image/jpeg",
  size: 1200,
  kind: "image" as const,
  category: "Gallery" as const,
};
describe("central media CMS", () => {
  it("denies anonymous and non-admin upload sessions", async () => {
    const t = app.createTest();
    await expect(t.mutation(api.media.begin, details)).rejects.toThrow(
      "permission",
    );
    const { client } = await testSession(t, { admin: false });
    await expect(client.mutation(api.media.begin, details)).rejects.toThrow(
      "permission",
    );
  });
  it("validates file formats and server-confirmed completion", async () => {
    const t = app.createTest();
    const { client } = await testSession(t);
    await expect(
      client.mutation(api.media.begin, {
        ...details,
        contentType: "image/svg+xml",
      }),
    ).rejects.toThrow("supported");
    await expect(
      client.mutation(api.media.begin, { ...details, size: 11 * 1024 * 1024 }),
    ).rejects.toThrow("limit");
    const { id } = await client.mutation(api.media.begin, details);
    const variant = {
      key: "media/id/thumbnail.webp",
      width: 480,
      height: 300,
      size: 1000,
      contentType: "image/webp",
    };
    await expect(
      client.mutation(api.media.complete, {
        id,
        secret: "wrong",
        checksum: "a".repeat(64),
        width: 480,
        height: 300,
        variants: [variant],
      }),
    ).rejects.toThrow("unavailable");
    expect(await t.query(api.media.published, {})).toEqual([]);
    await client.mutation(api.media.complete, {
      id,
      secret: process.env.MEDIA_API_SECRET!,
      checksum: "a".repeat(64),
      width: 480,
      height: 300,
      variants: [variant],
    });
    expect((await client.query(api.media.session, { id })).status).toBe(
      "draft",
    );
    await expect(
      client.mutation(api.media.markPublished, {
        id,
        secret: "wrong",
        expectedVersion: 2,
      }),
    ).rejects.toThrow("unavailable");
    await client.mutation(api.media.update, {
      id,
      title: "Pink chrome nails",
      alt: "Pink chrome manicure",
      description: "",
      category: "Products",
      tags: ["Chrome"],
    });
    await client.mutation(api.media.markPublished, {
      id,
      secret: process.env.MEDIA_API_SECRET!,
      expectedVersion: 3,
    });
    expect((await t.query(api.media.published, {}))[0].title).toBe(
      "Pink chrome nails",
    );
    const page = await client.query(api.media.list, {
      paginationOpts: { numItems: 24, cursor: null },
      status: "published",
    });
    expect(page.page).toHaveLength(1);
    expect(
      (await client.query(api.media.search, { text: "chrome" }))[0]._id,
    ).toBe(id);
    await client.mutation(api.media.setStatus, { id, status: "archived" });
    expect(await t.query(api.media.published, {})).toEqual([]);
  });
  it("keeps a published product's media available", async () => {
    const t = app.createTest();
    const { client } = await testSession(t);
    await client.mutation(api.admin.seedCatalog, {});
    const { id } = await client.mutation(api.media.begin, details);
    await client.mutation(api.media.complete, {
      id,
      secret: process.env.MEDIA_API_SECRET!,
      checksum: "a".repeat(64),
      width: 480,
      height: 300,
      variants: [
        {
          key: "media/test/thumbnail.webp",
          width: 480,
          height: 300,
          size: 100,
          contentType: "image/webp",
        },
      ],
    });
    await client.mutation(api.media.update, {
      id,
      title: "Pink",
      alt: "Pink manicure",
      description: "",
      category: "Products",
      tags: [],
    });
    await client.mutation(api.media.markPublished, {
      id,
      secret: process.env.MEDIA_API_SECRET!,
      expectedVersion: 3,
    });
    const { id: _old, ...sample } = seed.products[0];
    await client.mutation(api.admin.saveProduct, {
      product: {
        ...sample,
        name: "Media linked set",
        slug: "media-linked-set",
        images: [{ mediaId: id, url: "", alt: "Pink manicure" }],
        status: "active",
      },
    });
    await expect(
      client.mutation(api.media.setStatus, { id, status: "archived" }),
    ).rejects.toThrow("used by a published product");
  });
  it("uses published media in the homepage hero and protects that reference", async () => {
    const t = app.createTest();
    const { client } = await testSession(t);
    const { id } = await client.mutation(api.media.begin, details);
    await client.mutation(api.media.complete, {
      id,
      secret: process.env.MEDIA_API_SECRET!,
      checksum: "b".repeat(64),
      width: 480,
      height: 300,
      variants: [
        {
          key: "media/home/thumbnail.webp",
          width: 480,
          height: 300,
          size: 100,
          contentType: "image/webp",
        },
      ],
    });
    await client.mutation(api.media.update, {
      id,
      title: "Hero nails",
      alt: "Pink nails",
      description: "",
      category: "Banners",
      tags: [],
    });
    await client.mutation(api.media.markPublished, {
      id,
      secret: process.env.MEDIA_API_SECRET!,
      expectedVersion: 3,
    });
    await client.mutation(api.admin.saveSettings, {
      announcement: "New arrivals",
      acceptingBookings: true,
      heroTitle: "Fresh",
      heroAccent: "nails.",
      heroTail: "Today.",
      heroDescription: "Shop the new collection.",
      heroMediaId: id,
    });
    expect((await t.query(api.catalog.list, {})).settings.heroTitle).toBe(
      "Fresh",
    );
    await expect(
      client.mutation(api.media.setStatus, { id, status: "archived" }),
    ).rejects.toThrow("homepage");
  });
  it("blocks cross-owner session access", async () => {
    const t = app.createTest();
    const { client: owner } = await testSession(t);
    const { id } = await owner.mutation(api.media.begin, details);
    const { client: other } = await testSession(t);
    await expect(other.query(api.media.session, { id })).rejects.toThrow(
      "not found",
    );
  });
});
