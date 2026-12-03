import { beforeEach, describe, expect, it, vi } from "vitest";
import { defineTestApp } from "convex-test";
import schema from "../convex/schema";
import * as admin from "../convex/admin";
import * as catalog from "../convex/catalog";
import * as bookings from "../convex/bookings";
import { seed } from "../lib/seed";
import { indiaToday } from "../lib/commerce";

const app = defineTestApp({ schema }).defineModules({
  admin,
  catalog,
  bookings,
});
const { api } = app;
function newProduct(status: "draft" | "active" = "draft") {
  const { id: _id, ...product } = seed.products.find((p) => p.featured)!;
  return {
    ...product,
    status,
    name: "CMS test set",
    slug: "cms-test-set",
    images: [{ url: "/images/glazee-artwork.jpg", alt: "CMS test set" }],
  };
}
beforeEach(() => {
  vi.stubEnv("ADMIN_SUBJECTS", "user_store_owner");
});
describe("Convex CMS authorization and publishing", () => {
  it("connects a registered storage image to a published product", async () => {
    const t = app.createTest();
    const owner = t.withIdentity({ subject: "user_store_owner" });
    await owner.mutation(api.admin.seedCatalog, {});
    const storageId = await t.run((ctx) =>
      ctx.storage.store(
        new Blob([new Uint8Array([82, 73, 70, 70])], { type: "image/webp" }),
      ),
    );
    const url = await owner.mutation(api.admin.registerImage, { storageId });
    expect(url).toBeTruthy();
    const product = newProduct("active");
    const id = await owner.mutation(api.admin.saveProduct, {
      product: {
        ...product,
        images: [{ storageId, url: url!, alt: "Uploaded nail set" }],
      },
    });
    const saved = (await t.query(api.catalog.list, {})).products.find(
      (p) => p.id === id,
    )!;
    expect(saved.images[0].storageId).toBe(storageId);
    expect(saved.images[0].url).toBeTruthy();
  });
  it("rejects anonymous and non-admin writes, including signed upload URLs", async () => {
    const t = app.createTest();
    expect(await t.query(api.admin.dashboard, {})).toBeNull();
    await expect(t.mutation(api.admin.uploadUrl, {})).rejects.toThrow(
      "permission",
    );
    await expect(
      t
        .withIdentity({ subject: "user_customer" })
        .mutation(api.admin.saveProduct, { product: newProduct() }),
    ).rejects.toThrow("permission");
  });
  it("publishes uploaded products immediately, hides drafts, archives and restores", async () => {
    const t = app.createTest();
    const owner = t.withIdentity({ subject: "user_store_owner" });
    await owner.mutation(api.admin.seedCatalog, {});
    const id = await owner.mutation(api.admin.saveProduct, {
      product: newProduct(),
    });
    expect(
      (await t.query(api.catalog.list, {})).products.some((p) => p.id === id),
    ).toBe(false);
    await owner.mutation(api.admin.saveProduct, {
      id,
      product: newProduct("active"),
    });
    const published = (await t.query(api.catalog.list, {})).products.find(
      (p) => p.id === id,
    );
    expect(published?.images[0].url).toBe("/images/glazee-artwork.jpg");
    await owner.mutation(api.admin.archiveProduct, { id });
    expect(
      (await t.query(api.catalog.list, {})).products.some((p) => p.id === id),
    ).toBe(false);
    await owner.mutation(api.admin.saveProduct, {
      id,
      product: newProduct("active"),
    });
    expect(
      (await t.query(api.catalog.list, {})).products.some((p) => p.id === id),
    ).toBe(true);
  });
  it("validates duplicate slugs, stock, image origins and empty images on the server", async () => {
    const t = app.createTest();
    const owner = t.withIdentity({ subject: "user_store_owner" });
    await owner.mutation(api.admin.seedCatalog, {});
    await owner.mutation(api.admin.saveProduct, { product: newProduct() });
    await expect(
      owner.mutation(api.admin.saveProduct, { product: newProduct() }),
    ).rejects.toThrow("slug already exists");
    await expect(
      owner.mutation(api.admin.saveProduct, {
        product: { ...newProduct(), slug: "bad-stock", stock: -1 },
      }),
    ).rejects.toThrow("stock");
    await expect(
      owner.mutation(api.admin.saveProduct, {
        product: {
          ...newProduct(),
          slug: "bad-image",
          images: [
            { url: "https://attacker.example/tracker.jpg", alt: "Image" },
          ],
        },
      }),
    ).rejects.toThrow("Upload an image");
    await expect(
      owner.mutation(api.admin.saveProduct, {
        product: { ...newProduct(), slug: "empty-image", images: [] },
      }),
    ).rejects.toThrow("one and six");
  });
  it("renames categories without losing their product assignments", async () => {
    const t = app.createTest();
    const owner = t.withIdentity({ subject: "user_store_owner" });
    await owner.mutation(api.admin.seedCatalog, {});
    const before = (await owner.query(api.admin.dashboard, {}))!;
    const category = before.categories.find((c) => c.name === "Mood")!;
    const affected = before.products.filter((p) => p.category === "Mood");
    await owner.mutation(api.admin.saveCategory, {
      id: category._id,
      name: "Your Mood",
      subtitle: category.subtitle,
      image: category.image,
    });
    const after = await t.query(api.catalog.list, {});
    expect(
      after.products.filter((p) => p.category === "Your Mood"),
    ).toHaveLength(affected.length);
  });
  it("never exposes booking contact details through the public catalogue", async () => {
    const t = app.createTest();
    const publicData = await t.query(api.catalog.list, {});
    expect(Object.keys(publicData).sort()).toEqual([
      "categories",
      "posts",
      "products",
      "settings",
    ]);
  });
});
describe("booking reservations", () => {
  it("prevents duplicate slots and conflicting reactivations", async () => {
    const t = app.createTest();
    const owner = t.withIdentity({ subject: "user_store_owner" });
    const date = new Date(`${indiaToday()}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 1);
    const details = {
      date: date.toISOString().slice(0, 10),
      time: "11:30 AM",
      name: "Test Customer",
      email: "test@example.com",
      phone: "+919999999999",
      notes: "",
    };
    const first = await t.mutation(api.bookings.create, details);
    await expect(
      t.mutation(api.bookings.create, {
        ...details,
        email: "second@example.com",
      }),
    ).rejects.toThrow("just booked");
    await owner.mutation(api.bookings.updateStatus, {
      id: first,
      status: "cancelled",
    });
    await t.mutation(api.bookings.create, {
      ...details,
      email: "second@example.com",
    });
    await expect(
      owner.mutation(api.bookings.updateStatus, {
        id: first,
        status: "confirmed",
      }),
    ).rejects.toThrow("already reserved");
  });
  it("respects the store booking pause and rejects same-day requests", async () => {
    const t = app.createTest();
    const owner = t.withIdentity({ subject: "user_store_owner" });
    const details = {
      date: indiaToday(),
      time: "11:30 AM",
      name: "Test Customer",
      email: "test@example.com",
      phone: "+919999999999",
      notes: "",
    };
    await expect(t.mutation(api.bookings.create, details)).rejects.toThrow(
      "tomorrow",
    );
    await owner.mutation(api.admin.saveSettings, {
      announcement: "Hello",
      acceptingBookings: false,
    });
    await expect(t.mutation(api.bookings.create, details)).rejects.toThrow(
      "paused",
    );
  });
});
