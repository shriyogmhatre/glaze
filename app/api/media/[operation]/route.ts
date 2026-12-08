import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  configured,
  inspectOriginal,
  publishObjects,
  publicUrl,
  signedPreview,
  signedUpload,
} from "@/lib/media/r2";
export const runtime = "nodejs";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ operation: string }> },
) {
  const { operation } = await params;
  if (!["start", "complete", "publish", "preview"].includes(operation))
    return Response.json({ error: "Unknown operation." }, { status: 404 });
  if (!configured())
    return Response.json(
      { error: "R2 media storage is not configured yet." },
      { status: 503 },
    );
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return Response.json({ error: "Origin not allowed." }, { status: 403 });
  const site = process.env.NEXT_PUBLIC_CONVEX_SITE_URL,
    url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!site || !url)
    return Response.json({ error: "Connect Convex first." }, { status: 503 });
  try {
    const auth = convexBetterAuthNextJs({
      convexSiteUrl: site,
      convexUrl: url,
    });
    const body = await request.json();
    if (operation === "start") {
      const row = await auth.fetchAuthMutation(api.media.begin, {
        fileName: body.fileName,
        contentType: body.contentType,
        size: body.size,
        kind: body.kind,
        category: body.category,
      });
      return Response.json({
        id: row.id,
        url: await signedUpload(row.key, body.contentType),
        expiresAt: row.expiresAt,
      });
    }
    const id = body.id as Id<"media">;
    const row = await auth.fetchAuthQuery(api.media.session, { id });
    if (operation === "preview")
      return Response.json({
        url:
          row.status === "published"
            ? publicUrl(
                row.kind === "image"
                  ? (row.variants[0]?.key ?? row.key)
                  : row.key,
              )
            : await signedPreview(
                row.kind === "image"
                  ? (row.variants[0]?.key ?? row.key)
                  : row.key,
              ),
      });
    if (operation === "complete") {
      if (row.status !== "uploading" && row.status !== "draft")
        throw new Error("Upload is not awaiting completion.");
      const result = await inspectOriginal(row.key, row.contentType, row.size);
      await auth.fetchAuthMutation(api.media.complete, {
        id,
        secret: process.env.MEDIA_API_SECRET!,
        ...result,
      });
      return Response.json({ ok: true });
    }
    if (row.status !== "draft" && row.status !== "published")
      throw new Error("Finish the draft before publishing.");
    await publishObjects(row);
    await auth.fetchAuthMutation(api.media.markPublished, {
      id,
      secret: process.env.MEDIA_API_SECRET!,
      expectedVersion: row.version,
    });
    return Response.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Media operation failed.";
    const safe =
      /permission|not found|expired|unsupported|invalid|incomplete|configured|changed|selected|draft|format|verified|awaiting|limit|available/i.test(
        message,
      )
        ? message
        : "Media operation failed. Please try again.";
    return Response.json(
      { error: safe },
      { status: /permission/i.test(safe) ? 403 : 400 },
    );
  }
}
