"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Archive,
  ArrowLeft,
  Check,
  Image as ImageIcon,
  Upload,
  Video,
  X,
} from "lucide-react";
import { Modal, ErrorMessage, errorText } from "@/components/ui";
import { useStore } from "@/components/store-provider";
const categories = [
  "Gallery",
  "Services",
  "Banners",
  "Products",
  "Videos",
  "Collections",
  "General",
] as const;
type Category = (typeof categories)[number];
type Row = NonNullable<
  ReturnType<typeof useQuery<typeof api.media.list>>
>["page"][number];
async function operation(name: string, data: object) {
  const response = await fetch(`/api/media/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error ?? "Media request failed.");
  return value;
}
function sendFile(
  url: string,
  file: File,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.timeout = 120000;
    signal.addEventListener("abort", abort, { once: true });
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      signal.removeEventListener("abort", abort);
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error("Upload failed. Retry this file."));
    };
    xhr.onerror = xhr.ontimeout = () =>
      reject(new Error("Connection interrupted. Retry this file."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    if (signal.aborted) reject(new Error("Upload cancelled."));
    else xhr.send(file);
  });
}
type QueueItem = {
  id: string;
  file: File;
  state: "waiting" | "uploading" | "processing" | "done" | "failed";
  progress: number;
  error: string;
};
export function MediaLibrary() {
  const { mode, notify } = useStore();
  if (mode === "demo")
    return (
      <div className="studio-wrap py-20">
        <Link href="/admin" className="text-link">
          <ArrowLeft size={16} /> Admin
        </Link>
        <h1 className="mt-10 text-5xl">Media library</h1>
        <p className="mt-5 text-muted">
          Connect Convex and configure Cloudflare R2 to use the shared media
          library.
        </p>
      </div>
    );
  return <ConnectedLibrary notify={notify} />;
}
function ConnectedLibrary({ notify }: { notify: (message: string) => void }) {
  const [cursor, setCursor] = useState<string | null>(null),
    [category, setCategory] = useState(""),
    [status, setStatus] = useState(""),
    [kind, setKind] = useState(""),
    [searchText, setSearchText] = useState(""),
    [selected, setSelected] = useState<Row | null>(null),
    [queue, setQueue] = useState<QueueItem[]>([]),
    [error, setError] = useState(""),
    [uploadCategory, setUploadCategory] = useState<Category>("General");
  const overview = useQuery(api.media.overview, {});
  const rows = useQuery(api.media.list, {
    paginationOpts: { numItems: 24, cursor },
    category: category || undefined,
    status: status || undefined,
    kind: kind || undefined,
  });
  const matches = useQuery(
    api.media.search,
    searchText.trim() ? { text: searchText.trim() } : "skip",
  );
  const displayed = searchText.trim()
    ? matches === undefined
      ? undefined
      : {
          page: matches.filter(
            (row) =>
              (!status || row.status === status) &&
              (!kind || row.kind === kind) &&
              (!category || row.category === category),
          ),
          isDone: true,
          continueCursor: "",
        }
    : rows;
  const controllers = useRef(new Map<string, AbortController>());
  const active = useRef(0);
  const pending = useRef<QueueItem[]>([]);
  const update = (id: string, change: Partial<QueueItem>) =>
    setQueue((q) =>
      q.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );
  async function process(item: QueueItem) {
    active.current++;
    const controller = new AbortController();
    controllers.current.set(item.id, controller);
    update(item.id, { state: "uploading", error: "" });
    try {
      const kind = item.file.type.startsWith("image/") ? "image" : "video";
      const started = await operation("start", {
        fileName: item.file.name,
        size: item.file.size,
        contentType: item.file.type,
        kind,
        category: uploadCategory,
      });
      await sendFile(started.url, item.file, controller.signal, (p) =>
        update(item.id, { progress: p }),
      );
      if (controller.signal.aborted) throw new Error("Upload cancelled.");
      update(item.id, { state: "processing", progress: 100 });
      await operation("complete", { id: started.id });
      update(item.id, { state: "done" });
      notify(`${item.file.name} is ready as a draft.`);
    } catch (e) {
      update(item.id, { state: "failed", error: errorText(e) });
    } finally {
      controllers.current.delete(item.id);
      active.current--;
      drain();
    }
  }
  function drain() {
    while (active.current < 3 && pending.current.length) {
      const item = pending.current.shift()!;
      void process(item);
    }
  }
  function add(files: FileList | null) {
    if (!files) return;
    const next = Array.from(files).map((file) => ({
      id: crypto.randomUUID(),
      file,
      state: "waiting" as const,
      progress: 0,
      error: "",
    }));
    setQueue((q) => [...q, ...next]);
    pending.current.push(...next);
    drain();
  }
  function retry(item: QueueItem) {
    update(item.id, { state: "waiting", progress: 0, error: "" });
    pending.current.push(item);
    drain();
  }
  useEffect(
    () => () => {
      for (const controller of controllers.current.values()) controller.abort();
    },
    [],
  );
  const statistics = [
    [`Assets`, overview?.total],
    [`Images`, overview?.images],
    [`Videos`, overview?.videos],
    [`Published`, overview?.published],
    [`Drafts`, overview?.drafts],
    [`Archived`, overview?.archived],
    [
      `Storage`,
      overview ? `${(overview.bytes / 1024 / 1024).toFixed(1)} MB` : "—",
    ],
  ];
  return (
    <main id="main" className="media-page studio-wrap">
      <div className="media-top">
        <div>
          <Link href="/admin" className="text-link">
            <ArrowLeft size={16} /> Back to studio
          </Link>
          <p className="studio-kicker mt-8">GLAZEE CONTENT STUDIO</p>
          <h1>Media library</h1>
          <p>
            One place for your images and short films. Uploads stay private
            drafts until you publish.
          </p>
        </div>
        <label className="btn media-upload-button">
          <Upload size={17} /> Upload files
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
            onChange={(e) => {
              add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <div className="media-overview">
        {statistics.map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value ?? "—"}</strong>
          </div>
        ))}
      </div>
      <div className="media-toolbar">
        <label>
          Search media
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Title, filename or tag"
          />
        </label>
        <label>
          Upload category
          <select
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as Category)}
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setCursor(null);
            }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Type
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setCursor(null);
            }}
          >
            <option value="">All types</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
          </select>
        </label>
        <label>
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setCursor(null);
            }}
          >
            <option value="">All statuses</option>
            {["uploading", "draft", "published", "archived", "failed"].map(
              (s) => (
                <option key={s}>{s}</option>
              ),
            )}
          </select>
        </label>
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!!queue.length && (
        <section className="media-queue" aria-label="Upload queue">
          <h2>Uploads</h2>
          {queue.map((item) => (
            <div key={item.id} className="media-queue-item">
              <span>
                {item.file.name}
                <small>
                  {item.state}
                  {item.error ? ` · ${item.error}` : ""}
                </small>
              </span>
              <progress
                value={item.progress}
                max={100}
                aria-label={`Upload ${item.file.name}`}
              />
              {item.state === "uploading" ? (
                <button
                  className="icon-btn"
                  aria-label={`Cancel ${item.file.name}`}
                  onClick={() => controllers.current.get(item.id)?.abort()}
                >
                  <X size={16} />
                </button>
              ) : item.state === "failed" ? (
                <button className="text-link" onClick={() => retry(item)}>
                  Retry
                </button>
              ) : item.state === "done" ? (
                <Check size={18} />
              ) : null}
            </div>
          ))}
        </section>
      )}
      {displayed === undefined ? (
        <div className="media-grid" role="status" aria-label="Loading media">
          {Array.from({ length: 8 }, (_, i) => (
            <div className="media-skeleton" key={i} />
          ))}
        </div>
      ) : displayed.page.length ? (
        <div className="media-grid">
          {displayed.page.map((row) => (
            <MediaCard
              key={row._id}
              row={row}
              onClick={() => setSelected(row)}
            />
          ))}
        </div>
      ) : (
        <div className="media-empty">
          <ImageIcon size={36} />
          <h2>No media here yet</h2>
          <p>Upload images or videos to start your library.</p>
        </div>
      )}
      {displayed && !displayed.isDone && (
        <button
          className="btn btn-outline media-more"
          onClick={() => setCursor(displayed.continueCursor)}
        >
          Next page
        </button>
      )}
      {cursor && (
        <button
          className="text-link media-more"
          onClick={() => setCursor(null)}
        >
          First page
        </button>
      )}
      {selected && (
        <MediaDetails
          key={selected._id}
          row={selected}
          onClose={() => setSelected(null)}
          onError={setError}
          notify={notify}
        />
      )}
    </main>
  );
}
function MediaCard({ row, onClick }: { row: Row; onClick: () => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let live = true;
    operation("preview", { id: row._id })
      .then((v) => {
        if (live) setUrl(v.url);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [row._id, row.version]);
  return (
    <button className="media-card" onClick={onClick}>
      <div className="media-card-art">
        {url && row.kind === "image" ? (
          <img src={url} alt="" loading="lazy" />
        ) : row.kind === "video" ? (
          <Video size={40} />
        ) : (
          <ImageIcon size={40} />
        )}
      </div>
      <span className="media-card-title">{row.title}</span>
      <span className="media-card-meta">
        {row.category} · {row.status} · {(row.size / 1024 / 1024).toFixed(1)} MB
      </span>
    </button>
  );
}
function MediaDetails({
  row,
  onClose,
  onError,
  notify,
}: {
  row: Row;
  onClose: () => void;
  onError: (s: string) => void;
  notify: (s: string) => void;
}) {
  const [title, setTitle] = useState(row.title),
    [alt, setAlt] = useState(row.alt),
    [description, setDescription] = useState(row.description),
    [tags, setTags] = useState(row.tags.join(", ")),
    [category, setCategory] = useState<Category>(row.category),
    [busy, setBusy] = useState(false),
    [detailError, setDetailError] = useState(""),
    [url, setUrl] = useState("");
  const update = useMutation(api.media.update),
    setStatus = useMutation(api.media.setStatus);
  useEffect(() => {
    operation("preview", { id: row._id })
      .then((v) => setUrl(v.url))
      .catch((e) => setDetailError(errorText(e)));
  }, [row._id]);
  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    onError("");
    setDetailError("");
    try {
      await action();
      notify(message);
      onClose();
    } catch (e) {
      setDetailError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="Media details" onClose={onClose} wide>
      <div className="media-details">
        {url ? (
          row.kind === "image" ? (
            <img src={url} alt={alt || title} />
          ) : (
            <video
              src={url}
              controls
              playsInline
              preload="metadata"
              aria-label={title}
            />
          )
        ) : (
          <div className="media-skeleton" />
        )}
        <div className="media-details-fields">
          {detailError && <ErrorMessage>{detailError}</ErrorMessage>}
          <label className="form-label">
            Title
            <input
              className="input"
              value={title}
              maxLength={120}
              required
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          {row.kind === "image" && (
            <label className="form-label">
              Alternative text
              <input
                className="input"
                value={alt}
                maxLength={200}
                required
                onChange={(e) => setAlt(e.target.value)}
              />
            </label>
          )}
          <label className="form-label">
            Description
            <textarea
              className="input"
              value={description}
              maxLength={2000}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label className="form-label">
            Category
            <select
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="form-label">
            Tags, separated by commas
            <input
              className="input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </label>
          <p className="text-sm text-muted">
            {row.fileName} · {row.contentType} ·{" "}
            {(row.size / 1024 / 1024).toFixed(2)} MB
            <br />
            Uploaded {new Date(row.createdAt).toLocaleDateString()} ·{" "}
            {row.variants.length} optimized variants
          </p>
          <div className="media-details-actions">
            <button
              className="btn"
              disabled={
                busy || !title.trim() || (row.kind === "image" && !alt.trim())
              }
              onClick={() =>
                run(
                  () =>
                    update({
                      id: row._id,
                      title,
                      alt,
                      description,
                      category,
                      tags: tags
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean),
                    }),
                  "Media details saved.",
                )
              }
            >
              Save details
            </button>
            {row.status === "draft" && (
              <button
                className="btn btn-outline"
                disabled={busy || (row.kind === "image" && !alt.trim())}
                onClick={() =>
                  run(async () => {
                    await update({
                      id: row._id,
                      title,
                      alt,
                      description,
                      category,
                      tags: tags
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean),
                    });
                    await operation("publish", { id: row._id });
                  }, "Media published.")
                }
              >
                Publish
              </button>
            )}
            {row.status === "published" && (
              <button
                className="btn btn-outline"
                disabled={busy}
                onClick={() =>
                  run(
                    () => setStatus({ id: row._id, status: "draft" }),
                    "Media unpublished.",
                  )
                }
              >
                Unpublish
              </button>
            )}
            {row.status === "archived" ? (
              <button
                className="text-link"
                disabled={busy}
                onClick={() =>
                  run(
                    () => setStatus({ id: row._id, status: "draft" }),
                    "Media restored as draft.",
                  )
                }
              >
                Restore draft
              </button>
            ) : (
              <button
                className="text-link"
                disabled={busy}
                onClick={() =>
                  run(
                    () => setStatus({ id: row._id, status: "archived" }),
                    "Media archived.",
                  )
                }
              >
                <Archive size={16} /> Archive
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
