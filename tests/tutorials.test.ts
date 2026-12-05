import { beforeEach, describe, expect, it, vi } from "vitest";
import { backend as app, testSession } from "./backend";
import {
  validateVideo,
  durationLabel,
  DEMO_VIDEO_BYTES,
  MAX_VIDEO_BYTES,
} from "../lib/tutorial-media";
const { api } = app;
beforeEach(() => vi.stubEnv("ADMIN_SUBJECTS", ""));
async function fixture(
  t: ReturnType<typeof app.createTest>,
  owner: Awaited<ReturnType<typeof testSession>>["client"],
  type = "video/mp4",
) {
  const storageId = await t.run((ctx) =>
    ctx.storage.store(new Blob([new Uint8Array([0, 0, 0, 24])], { type })),
  );
  if (type === "video/mp4")
    await owner.mutation(api.tutorials.registerMedia, {
      storageId,
      kind: "video",
    });
  return storageId;
}
function lesson(
  storageId: Awaited<ReturnType<typeof fixture>>,
  status: "draft" | "published" = "draft",
) {
  return {
    title: "Perfect prep",
    summary: "Learn how to prepare your nails.",
    topic: "Prep & fit" as const,
    relatedGuideId: "prep",
    transcript: "Wash and dry your hands, then follow your kit instructions.",
    order: 1,
    status,
    videoStorageId: storageId,
    videoName: "lesson.mp4",
    duration: 20,
  };
}
describe("Tutorial CMS", () => {
  it("requires an active allowlisted session for uploads, drafts and all writes", async () => {
    const t = app.createTest();
    await expect(t.mutation(api.tutorials.uploadUrl, {})).rejects.toThrow(
      "permission",
    );
    await expect(t.query(api.tutorials.adminList, {})).rejects.toThrow(
      "permission",
    );
    const { client } = await testSession(t, { admin: false });
    await expect(client.mutation(api.tutorials.uploadUrl, {})).rejects.toThrow(
      "permission",
    );
    const id = await fixture(t, client, "text/html");
    await expect(
      client.mutation(api.tutorials.registerMedia, {
        storageId: id,
        kind: "video",
      }),
    ).rejects.toThrow("permission");
    await expect(
      client.mutation(api.tutorials.save, { tutorial: lesson(id) }),
    ).rejects.toThrow("permission");
  });
  it("publishes, replaces, archives and restores without exposing drafts", async () => {
    const t = app.createTest();
    const { client } = await testSession(t);
    const first = await fixture(t, client);
    const id = await client.mutation(api.tutorials.save, {
      tutorial: lesson(first),
    });
    expect(await t.query(api.tutorials.list, {})).toEqual([]);
    expect((await client.query(api.tutorials.adminList, {}))[0].status).toBe(
      "draft",
    );
    await client.mutation(api.tutorials.save, {
      id,
      tutorial: lesson(first, "published"),
    });
    expect((await t.query(api.tutorials.list, {}))[0].videoUrl).toBeTruthy();
    const second = await fixture(t, client);
    await client.mutation(api.tutorials.save, {
      id,
      tutorial: { ...lesson(second, "published"), title: "Revised lesson" },
    });
    expect((await t.query(api.tutorials.list, {}))[0].videoStorageId).toBe(
      second,
    );
    await client.mutation(api.tutorials.setStatus, { id, status: "archived" });
    expect(await t.query(api.tutorials.list, {})).toEqual([]);
    await client.mutation(api.tutorials.setStatus, { id, status: "draft" });
    expect((await client.query(api.tutorials.adminList, {}))[0].status).toBe(
      "draft",
    );
  });
  it("rejects invalid MIME types, unregistered files and invalid metadata", async () => {
    const t = app.createTest();
    const { client } = await testSession(t);
    const invalid = await fixture(t, client, "text/html");
    await expect(
      client.mutation(api.tutorials.registerMedia, {
        storageId: invalid,
        kind: "video",
      }),
    ).rejects.toThrow("MP4");
    await expect(
      client.mutation(api.tutorials.save, { tutorial: lesson(invalid) }),
    ).rejects.toThrow("invalid");
    const id = await fixture(t, client);
    await expect(
      client.mutation(api.tutorials.save, {
        tutorial: { ...lesson(id), duration: -1 },
      }),
    ).rejects.toThrow("duration");
    await expect(
      client.mutation(api.tutorials.save, {
        tutorial: { ...lesson(id), order: 0.5 },
      }),
    ).rejects.toThrow("order");
    await expect(
      client.mutation(api.tutorials.save, {
        tutorial: { ...lesson(id), relatedGuideId: "missing" },
      }),
    ).rejects.toThrow("guide");
  });
  it("requires a transcript or registered captions to publish and removes optional attachments on replacement", async () => {
    const t = app.createTest();
    const { client } = await testSession(t);
    const file = await fixture(t, client);
    await expect(
      client.mutation(api.tutorials.save, {
        tutorial: { ...lesson(file, "published"), transcript: "" },
      }),
    ).rejects.toThrow("captions");
    const captions = await t.run((ctx) =>
      ctx.storage.store(
        new Blob(["WEBVTT\n\n00:00.000 --> 00:01.000\nPrep your nails."], {
          type: "text/vtt",
        }),
      ),
    );
    await client.mutation(api.tutorials.registerMedia, {
      storageId: captions,
      kind: "captions",
    });
    await expect(
      client.mutation(api.tutorials.save, {
        tutorial: { ...lesson(file, "published"), captionsStorageId: file },
      }),
    ).rejects.toThrow("invalid");
    const id = await client.mutation(api.tutorials.save, {
      tutorial: {
        ...lesson(file, "published"),
        transcript: "",
        captionsStorageId: captions,
      },
    });
    expect((await t.query(api.tutorials.list, {}))[0].captionsUrl).toBeTruthy();
    await client.mutation(api.tutorials.save, {
      id,
      tutorial: lesson(file, "published"),
    });
    expect(
      (await t.query(api.tutorials.list, {}))[0].captionsStorageId,
    ).toBeUndefined();
  });
  it("enforces empty file, type and live/demo size limits before uploading", () => {
    expect(() => validateVideo({ size: 0, type: "video/mp4" })).toThrow();
    expect(() =>
      validateVideo({ size: 10, type: "video/quicktime" }),
    ).toThrow();
    expect(() =>
      validateVideo({ size: MAX_VIDEO_BYTES + 1, type: "video/mp4" }),
    ).toThrow();
    expect(() =>
      validateVideo({ size: DEMO_VIDEO_BYTES + 1, type: "video/mp4" }, true),
    ).toThrow("10 MB");
    expect(() =>
      validateVideo({ size: MAX_VIDEO_BYTES, type: "video/webm" }),
    ).not.toThrow();
    expect(durationLabel(125)).toBe("2:05");
  });
});
