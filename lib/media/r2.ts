import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  CopyObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import sharp from "sharp";
import { createHash } from "node:crypto";
const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Configure ${name} on the Next.js server.`);
  return value;
};
export function configured() {
  return [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_PRIVATE_BUCKET",
    "R2_PUBLIC_BUCKET",
    "R2_PUBLIC_BASE_URL",
    "MEDIA_API_SECRET",
  ].every((k) => !!process.env[k]);
}
function client() {
  return new S3Client({
    region: "auto",
    endpoint: `https://${required("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: required("R2_ACCESS_KEY_ID"),
      secretAccessKey: required("R2_SECRET_ACCESS_KEY"),
    },
    forcePathStyle: true,
  });
}
const privateBucket = () => required("R2_PRIVATE_BUCKET");
const publicBucket = () => required("R2_PUBLIC_BUCKET");
export function publicUrl(key: string) {
  return `${required("R2_PUBLIC_BASE_URL").replace(/\/$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`;
}
export async function signedUpload(key: string, contentType: string) {
  return getSignedUrl(
    client(),
    new PutObjectCommand({
      Bucket: privateBucket(),
      Key: key,
      ContentType: contentType,
      CacheControl: "private, no-store",
    }),
    { expiresIn: 600 },
  );
}
export async function signedPreview(key: string) {
  return getSignedUrl(
    client(),
    new GetObjectCommand({ Bucket: privateBucket(), Key: key }),
    { expiresIn: 300 },
  );
}
export async function inspectOriginal(
  key: string,
  declaredType: string,
  declaredSize: number,
) {
  const s3 = client();
  const head = await s3.send(
    new HeadObjectCommand({ Bucket: privateBucket(), Key: key }),
  );
  if (head.ContentLength !== declaredSize || head.ContentType !== declaredType)
    throw new Error("Uploaded file does not match the selected file.");
  const object = await s3.send(
    new GetObjectCommand({ Bucket: privateBucket(), Key: key }),
  );
  const bytes = Buffer.from(await object.Body!.transformToByteArray());
  if (bytes.length !== declaredSize) throw new Error("Upload is incomplete.");
  const image = declaredType.startsWith("image/");
  const signature = image
    ? (declaredType === "image/jpeg" &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff) ||
      (declaredType === "image/png" &&
        bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      (declaredType === "image/webp" &&
        bytes.toString("ascii", 0, 4) === "RIFF" &&
        bytes.toString("ascii", 8, 12) === "WEBP")
    : (declaredType === "video/mp4" &&
        bytes.toString("ascii", 4, 8) === "ftyp") ||
      (declaredType === "video/webm" &&
        bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])));
  if (!signature) throw new Error("The uploaded file format is invalid.");
  const checksum = createHash("sha256").update(bytes).digest("hex");
  if (!image)
    return {
      checksum,
      variants: [] as {
        key: string;
        width: number;
        height: number;
        size: number;
        contentType: string;
      }[],
    };
  const input = sharp(bytes, { failOn: "error" }).rotate();
  const meta = await input.metadata();
  if (!meta.width || !meta.height || meta.width * meta.height > 50_000_000)
    throw new Error("Image dimensions are unsupported.");
  const variants: {
    key: string;
    width: number;
    height: number;
    size: number;
    contentType: string;
  }[] = [];
  for (const [name, target, quality] of [
    ["thumbnail", 480, 78],
    ["medium", 960, 83],
    ["large", 1600, 85],
  ] as const) {
    const width = Math.min(target, meta.width);
    if (variants.some((v) => v.width === width)) continue;
    const output = await sharp(bytes, { failOn: "error" })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    const variantKey = key.replace(
      /\/original$/,
      `/${name}-${checksum.slice(0, 16)}.webp`,
    );
    await s3.send(
      new PutObjectCommand({
        Bucket: privateBucket(),
        Key: variantKey,
        Body: output.data,
        ContentType: "image/webp",
        CacheControl: "private, no-store",
      }),
    );
    variants.push({
      key: variantKey,
      width: output.info.width,
      height: output.info.height,
      size: output.info.size,
      contentType: "image/webp",
    });
  }
  return { checksum, width: meta.width, height: meta.height, variants };
}
export async function publishObjects(row: {
  kind: string;
  key: string;
  contentType: string;
  variants: { key: string; contentType: string }[];
}) {
  const keys =
    row.kind === "video"
      ? [{ key: row.key, contentType: row.contentType }]
      : row.variants;
  if (!keys.length) throw new Error("No optimized media is available.");
  const s3 = client();
  for (const asset of keys) {
    await s3.send(
      new CopyObjectCommand({
        Bucket: publicBucket(),
        Key: asset.key,
        CopySource: `${privateBucket()}/${asset.key}`,
        ContentType: asset.contentType,
        MetadataDirective: "REPLACE",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    const check = await s3.send(
      new HeadObjectCommand({ Bucket: publicBucket(), Key: asset.key }),
    );
    if (!check.ContentLength)
      throw new Error("Published file could not be verified.");
  }
}
