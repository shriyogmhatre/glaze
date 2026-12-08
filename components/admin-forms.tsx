"use client";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Upload, X } from "lucide-react";
import type { AdminService } from "./admin-service";
import type { Category, CelebrityPost, Offer, Product } from "@/lib/types";
import { slugify } from "@/lib/commerce";
import { ErrorMessage, errorText, Modal } from "./ui";
import { MediaPicker } from "./media/media-picker";
import { useStore } from "./store-provider";

type ImageValue = Product["images"][number];
export function ImageUpload({
  images,
  onChange,
  service,
  multiple = false,
  onBusy,
}: {
  images: ImageValue[];
  onChange: (images: ImageValue[]) => void;
  service: AdminService;
  multiple?: boolean;
  onBusy: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [picker, setPicker] = useState(false);
  const { mode } = useStore();
  async function upload(files: FileList | null) {
    if (!files?.length) return;
    if (images.length + files.length > (multiple ? 6 : 1)) {
      setError(
        multiple
          ? "You can add up to six images."
          : "Remove the current image before replacing it.",
      );
      return;
    }
    setBusy(true);
    onBusy(true);
    setError("");
    const next = [...images];
    try {
      for (const file of Array.from(files)) {
        next.push(await service.upload(file));
        onChange([...next]);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }
  return (
    <div className="space-y-4">
      {images.length > 0 && (
        <div className="space-y-3">
          {images.map((image, index) => (
            <div key={image.url} className="flex items-center gap-3">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="80px"
                  className="object-cover"
                  unoptimized={image.url.startsWith("data:")}
                />
              </div>
              <label className="form-label flex-1">
                {index === 0
                  ? "Cover image description"
                  : `Image ${index + 1} description`}
                <input
                  className="field"
                  value={image.alt}
                  maxLength={200}
                  required
                  onChange={(e) =>
                    onChange(
                      images.map((i, n) =>
                        n === index ? { ...i, alt: e.target.value } : i,
                      ),
                    )
                  }
                />
              </label>
              <button
                type="button"
                className="icon-btn"
                disabled={busy}
                aria-label={`Remove image ${index + 1}`}
                onClick={() => onChange(images.filter((_, n) => n !== index))}
              >
                <X size={17} />
              </button>
            </div>
          ))}
        </div>
      )}
      {images.length < (multiple ? 6 : 1) && (
        <label
          className={`relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-sage px-5 py-8 text-center transition hover:bg-sage/5 focus-within:outline-3 focus-within:outline-offset-4 focus-within:outline-sage ${busy ? "opacity-50" : ""}`}
        >
          <Upload size={24} className="text-sage" />
          <span>
            {busy ? "Preparing your image…" : "Choose product images"}
          </span>
          <span className="text-sm text-muted">
            JPEG, PNG, WebP or AVIF · up to 5 MB each
          </span>
          <input
            type="file"
            aria-label="Upload images"
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={busy}
            multiple={multiple}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            onChange={(e) => {
              void upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {mode === "live" && images.length < (multiple ? 6 : 1) && (
        <button
          type="button"
          className="btn btn-outline"
          disabled={busy}
          onClick={() => setPicker(true)}
        >
          Choose from Media Library
        </button>
      )}
      {picker && (
        <MediaPicker
          onClose={() => setPicker(false)}
          onSelect={(image) => onChange([...images, image])}
        />
      )}
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </div>
  );
}
export function ProductForm({
  service,
  product,
  onClose,
  onSaved,
}: {
  service: AdminService;
  product?: Product;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [images, setImages] = useState<ImageValue[]>(product?.images ?? []);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || uploading) return;
    setError("");
    if (!images.length) {
      setError("Add at least one product image before saving.");
      return;
    }
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await service.saveProduct(
        {
          name: name.trim(),
          slug: slug.trim(),
          description: String(form.get("description")).trim(),
          category: String(form.get("category")),
          price: Number(form.get("price")),
          stock: Number(form.get("stock")),
          status: form.get("status") as Product["status"],
          featured: form.get("featured") === "on",
          tag: String(form.get("tag")).trim(),
          colors: product?.colors ?? ["#c7d0b8", "#f4e4c8"],
          images,
        },
        product?.id,
      );
      onSaved();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={product ? "Edit product" : "Add new product"}
      wide
      onClose={() => {
        if (!busy && !uploading) onClose();
      }}
    >
      <form onSubmit={submit} className="space-y-6">
        <fieldset disabled={busy} className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="form-label">
              Product name
              <input
                className="field"
                required
                maxLength={120}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!product) setSlug(slugify(e.target.value));
                }}
                placeholder="e.g. Sage Silk"
              />
            </label>
            <label className="form-label">
              Product slug
              <input
                className="field"
                required
                maxLength={160}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="sage-silk"
              />
            </label>
            <label className="form-label">
              Category
              <select
                className="field"
                name="category"
                defaultValue={
                  product?.category ?? service.data.categories[0]?.name
                }
                required
              >
                <option value="" disabled>
                  Choose a category
                </option>
                {service.data.categories.map((c) => (
                  <option key={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="form-label">
              Price (₹)
              <input
                className="field"
                name="price"
                type="number"
                min={1}
                max={1000000}
                step={1}
                required
                defaultValue={product?.price}
                placeholder="899"
              />
            </label>
            <label className="form-label">
              Stock
              <input
                className="field"
                name="stock"
                type="number"
                min={0}
                max={100000}
                step={1}
                required
                defaultValue={product?.stock ?? 0}
              />
            </label>
            <label className="form-label">
              Status
              <select
                className="field"
                name="status"
                defaultValue={product?.status ?? "draft"}
              >
                <option value="draft">Draft</option>
                <option value="active">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </div>
          <label className="form-label">
            Description
            <textarea
              className="field min-h-28"
              name="description"
              required
              maxLength={4000}
              defaultValue={product?.description}
              placeholder="Finish, shape, inspiration, and what’s included…"
            />
          </label>
          <label className="form-label">
            Product badge (optional)
            <input
              className="field"
              name="tag"
              maxLength={40}
              defaultValue={product?.tag}
              placeholder="e.g. Best seller"
            />
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="featured"
              defaultChecked={product?.featured}
              className="h-4 w-4 accent-[#828e75]"
            />
            Feature in the home page best sellers
          </label>
          <div>
            <h3 className="mb-4 text-xl">Product images</h3>
            <ImageUpload
              images={images}
              onChange={setImages}
              service={service}
              multiple
              onBusy={setUploading}
            />
          </div>
        </fieldset>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-6">
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy || uploading}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="btn"
            disabled={
              busy ||
              uploading ||
              !service.ready ||
              !service.data.categories.length
            }
          >
            {uploading ? "Uploading…" : busy ? "Saving…" : "Save product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

type Entity =
  | { kind: "category"; value?: Category }
  | { kind: "post"; value?: CelebrityPost }
  | { kind: "offer"; value?: Offer };
export function EntityForm({
  entity,
  service,
  onClose,
  onSaved,
}: {
  entity: Entity;
  service: AdminService;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const imageValue = entity.kind !== "offer" && entity.value?.image;
  const [images, setImages] = useState<ImageValue[]>(
    imageValue
      ? [
          {
            url: imageValue,
            alt: entity.value?.name ?? "Image",
            storageId: (
              entity.value as
                (Category & { imageStorageId?: string }) | undefined
            )?.imageStorageId,
          },
        ]
      : [],
  );
  const title = `${entity.value ? "Edit" : "Add"} ${entity.kind === "post" ? "celebrity post" : entity.kind}`;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || uploading) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (entity.kind === "offer")
        await service.saveOffer(
          {
            code: String(form.get("code")).trim().toUpperCase(),
            percent: Number(form.get("percent")),
            expires: String(form.get("expires")),
            active: form.get("active") === "on",
          },
          entity.value?.id,
        );
      else {
        if (!images.length) throw new Error("Add a cover image before saving.");
        const common = {
          name: String(form.get("name")).trim(),
          image: images[0].url,
          imageStorageId: images[0].storageId,
        };
        if (entity.kind === "category")
          await service.saveCategory(
            { ...common, subtitle: String(form.get("subtitle")).trim() },
            entity.value?.id,
          );
        else
          await service.savePost(
            {
              ...common,
              handle: String(form.get("handle")).trim(),
              caption: String(form.get("caption")).trim(),
            },
            entity.value?.id,
          );
      }
      onSaved();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={title}
      onClose={() => {
        if (!busy && !uploading) onClose();
      }}
    >
      <form onSubmit={submit} className="space-y-5">
        <fieldset disabled={busy} className="space-y-5">
          {entity.kind === "offer" ? (
            <>
              <label className="form-label">
                Offer code
                <input
                  className="field uppercase"
                  name="code"
                  required
                  minLength={3}
                  maxLength={30}
                  pattern="[a-zA-Z0-9]+"
                  defaultValue={entity.value?.code}
                  placeholder="WELCOME10"
                />
              </label>
              <label className="form-label">
                Discount percentage
                <input
                  className="field"
                  name="percent"
                  type="number"
                  required
                  min={1}
                  max={100}
                  step={1}
                  defaultValue={entity.value?.percent ?? 10}
                />
              </label>
              <label className="form-label">
                Expiry date
                <input
                  className="field"
                  name="expires"
                  type="date"
                  required
                  defaultValue={entity.value?.expires}
                />
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={entity.value?.active ?? true}
                  className="h-4 w-4 accent-[#828e75]"
                />
                Active
              </label>
            </>
          ) : (
            <>
              <label className="form-label">
                {entity.kind === "post" ? "Name" : "Category name"}
                <input
                  className="field"
                  name="name"
                  required
                  maxLength={80}
                  defaultValue={entity.value?.name}
                />
              </label>
              {entity.kind === "category" ? (
                <label className="form-label">
                  Subtitle
                  <input
                    className="field"
                    name="subtitle"
                    required
                    maxLength={120}
                    defaultValue={entity.value?.subtitle}
                    placeholder="Freshly picked"
                  />
                </label>
              ) : (
                <>
                  <label className="form-label">
                    Instagram handle
                    <input
                      className="field"
                      name="handle"
                      required
                      maxLength={100}
                      defaultValue={entity.value?.handle}
                      placeholder="@yourhandle"
                    />
                  </label>
                  <label className="form-label">
                    Caption
                    <input
                      className="field"
                      name="caption"
                      required
                      maxLength={200}
                      defaultValue={entity.value?.caption}
                    />
                  </label>
                </>
              )}
              <ImageUpload
                images={images}
                onChange={setImages}
                service={service}
                onBusy={setUploading}
              />
            </>
          )}
        </fieldset>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <div className="flex justify-end gap-3 pt-3">
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy || uploading}
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="btn" disabled={busy || uploading}>
            {busy ? "Saving…" : uploading ? "Uploading…" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export type { Entity };
