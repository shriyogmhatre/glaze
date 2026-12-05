"use client";
import { useEffect, useRef, useState } from "react";
import { Archive, Film, Pencil, Plus, Upload, X } from "lucide-react";
import { TutorialAdminService, type TutorialService } from "./tutorial-service";
import { Modal, EmptyState, ErrorMessage, errorText } from "./ui";
import { useStore } from "./store-provider";
import { guides } from "@/lib/tutorials";
import {
  durationLabel,
  inspectVideo,
  prepareCaptions,
  type TutorialInput,
  type TutorialVideo,
} from "@/lib/tutorial-media";
type ImageUpload = (
  file: File,
) => Promise<{ url: string; storageId?: string; alt: string }>;
export function AdminTutorials({ imageUpload }: { imageUpload: ImageUpload }) {
  return (
    <TutorialAdminService>
      {(service) => <Manager service={service} imageUpload={imageUpload} />}
    </TutorialAdminService>
  );
}
function Manager({
  service,
  imageUpload,
}: {
  service: TutorialService;
  imageUpload: ImageUpload;
}) {
  const { notify } = useStore();
  const [editing, setEditing] = useState<TutorialVideo | "new" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [archived, setArchived] = useState(false);
  async function status(video: TutorialVideo) {
    setBusy(video.id);
    setError("");
    try {
      await service.setStatus(
        video.id,
        video.status === "archived" ? "draft" : "archived",
      );
      notify(
        video.status === "archived"
          ? "Restored as draft."
          : "Tutorial archived. It is hidden from the website.",
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  }
  const videos = service.videos?.filter(
    (v) => archived || v.status !== "archived",
  );
  return (
    <section className="video-manager">
      <div className="video-manager-heading">
        <div>
          <p className="studio-kicker">YOUR TECHNIQUE, ON FILM</p>
          <h2>The tutorial studio</h2>
          <p>
            Upload a lesson, add an accessible transcript or captions, then
            publish it to the tutorial page.
          </p>
        </div>
        <button
          className="btn"
          disabled={!service.videos}
          onClick={() => setEditing("new")}
        >
          <Plus size={17} /> Add video
        </button>
      </div>
      <div className="video-stats">
        <span>
          <strong>
            {service.videos?.filter((v) => v.status === "published").length ??
              "—"}
          </strong>{" "}
          Published
        </span>
        <span>
          <strong>
            {service.videos?.filter((v) => v.status === "draft").length ?? "—"}
          </strong>{" "}
          Drafts
        </span>
        <label>
          <input
            type="checkbox"
            checked={archived}
            onChange={(e) => setArchived(e.target.checked)}
          />{" "}
          Show archived
        </label>
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {videos === undefined ? (
        <p role="status">Loading tutorials…</p>
      ) : !videos.length ? (
        <EmptyState title="Your first lesson starts here.">
          Upload your own MP4 or WebM. Drafts stay off the website until you
          publish.
        </EmptyState>
      ) : (
        <div className="admin-video-grid">
          {videos.map((video) => (
            <article className="admin-video-card" key={video.id}>
              <div className="admin-video-preview">
                <video
                  src={video.videoUrl}
                  poster={video.posterUrl}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={`Preview ${video.title}`}
                />
              </div>
              <div className="admin-video-copy">
                <div className="flex items-center justify-between gap-3">
                  <span className={`video-status video-status-${video.status}`}>
                    {video.status}
                  </span>
                  <span className="text-xs text-muted">
                    {durationLabel(video.duration)} · Order {video.order}
                  </span>
                </div>
                <h3>{video.title}</h3>
                <p>{video.summary}</p>
                <div className="flex flex-wrap gap-3">
                  <button
                    className="btn btn-outline"
                    disabled={!!busy}
                    onClick={() => setEditing(video)}
                  >
                    <Pencil size={15} /> Edit
                  </button>
                  <button
                    className="text-link"
                    disabled={!!busy}
                    onClick={() => status(video)}
                  >
                    <Archive size={15} />
                    {busy === video.id
                      ? "Saving…"
                      : video.status === "archived"
                        ? "Restore draft"
                        : "Archive"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && (
        <VideoEditor
          key={typeof editing === "string" ? "new" : editing.id}
          video={editing === "new" ? undefined : editing}
          service={service}
          imageUpload={imageUpload}
          onClose={() => setEditing(null)}
          onSaved={() => {
            notify(
              "Tutorial saved. Published videos appear on the tutorial page immediately.",
            );
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}
function VideoEditor({
  video,
  service,
  imageUpload,
  onClose,
  onSaved,
}: {
  video?: TutorialVideo;
  service: TutorialService;
  imageUpload: ImageUpload;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [value, setValue] = useState<TutorialInput>(() =>
    video
      ? (({ id: _id, ...rest }) => rest)(video)
      : {
          title: "",
          summary: "",
          topic: "Prep & fit",
          relatedGuideId: "prep",
          transcript: "",
          order: 0,
          status: "draft",
          videoName: "",
          duration: 0,
          videoUrl: "",
        },
  );
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState("");
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      controller.current?.abort();
    };
  }, []);
  const busy = !!uploading || saving;
  const change = <K extends keyof TutorialInput>(
    key: K,
    next: TutorialInput[K],
  ) => setValue((v) => ({ ...v, [key]: next }));
  function close() {
    if (!saving) {
      controller.current?.abort();
      onClose();
    }
  }
  async function upload(file: File, kind: "video" | "captions" | "poster") {
    setError("");
    setProgress(0);
    setUploading(kind);
    const abort = new AbortController();
    controller.current = abort;
    try {
      if (kind === "poster") {
        const result = await imageUpload(file);
        if (alive.current && !abort.signal.aborted)
          setValue((v) => ({
            ...v,
            posterUrl: result.url,
            posterStorageId: result.storageId,
          }));
      } else {
        const duration =
          kind === "video"
            ? await inspectVideo(file, service.demo, abort.signal)
            : 0;
        const prepared =
          kind === "captions" ? await prepareCaptions(file) : file;
        if (abort.signal.aborted)
          throw new DOMException("Upload cancelled.", "AbortError");
        const result = await service.upload(
          prepared,
          kind,
          abort.signal,
          setProgress,
        );
        if (alive.current && !abort.signal.aborted)
          setValue((v) =>
            kind === "video"
              ? {
                  ...v,
                  videoUrl: result.url,
                  videoStorageId: result.storageId,
                  videoName: file.name,
                  duration,
                }
              : {
                  ...v,
                  captionsUrl: result.url,
                  captionsStorageId: result.storageId,
                },
          );
      }
    } catch (e) {
      if (alive.current)
        setError(
          e instanceof DOMException && e.name === "AbortError"
            ? "Upload cancelled. Your previous file is still selected."
            : errorText(e),
        );
    } finally {
      if (alive.current) {
        setUploading("");
        controller.current = null;
      }
    }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!value.videoUrl) {
      setError("Upload a video before saving.");
      return;
    }
    if (
      value.status === "published" &&
      value.transcript.trim().length < 20 &&
      !value.captionsUrl
    ) {
      setError(
        "Add captions or a written transcript of at least 20 characters before publishing.",
      );
      return;
    }
    setSaving(true);
    try {
      await service.save(value, video?.id);
      onSaved();
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  }
  const field = (
    label: string,
    key: "title" | "summary" | "transcript",
    max: number,
    multiline = false,
  ) => (
    <label className="form-label">
      {label}
      {multiline ? (
        <textarea
          className="input"
          value={value[key]}
          maxLength={max}
          required={key === "summary"}
          rows={key === "transcript" ? 5 : 2}
          onChange={(e) => change(key, e.target.value)}
        />
      ) : (
        <input
          className="input"
          value={value[key]}
          maxLength={max}
          required
          onChange={(e) => change(key, e.target.value)}
        />
      )}
    </label>
  );
  return (
    <Modal
      title={video ? "Edit tutorial" : "New tutorial"}
      onClose={close}
      wide
    >
      <form onSubmit={submit} className="video-editor">
        <fieldset disabled={busy} className="video-fields">
          {field("Lesson title", "title", 100)}
          {field("Short introduction", "summary", 400, true)}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="form-label">
              Topic
              <select
                className="input"
                value={value.topic}
                onChange={(e) =>
                  change("topic", e.target.value as TutorialVideo["topic"])
                }
              >
                {["Prep & fit", "Application", "Aftercare"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="form-label">
              Related written guide
              <select
                className="input"
                value={value.relatedGuideId}
                onChange={(e) => change("relatedGuideId", e.target.value)}
              >
                {guides.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="media-upload-box">
            <span className="studio-kicker">
              <Film size={15} /> LESSON VIDEO
            </span>
            <p>
              MP4 (H.264 recommended) or WebM ·{" "}
              {service.demo ? "10 MB local demo" : "100 MB maximum"}. Upload
              completes before you save.
            </p>
            {value.videoUrl && (
              <>
                <video
                  key={value.videoUrl}
                  src={value.videoUrl}
                  poster={value.posterUrl}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label="Lesson preview"
                />
                <p className="media-filename">
                  {value.videoName} · {durationLabel(value.duration)}
                </p>
              </>
            )}
            <label className="form-label">
              {value.videoUrl ? "Replace video" : "Choose video"}
              <input
                className="input"
                type="file"
                accept="video/mp4,video/webm,.mp4,.webm"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void upload(f, "video");
                }}
              />
            </label>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="form-label">
                Cover image (optional)
                <input
                  className="input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void upload(f, "poster");
                  }}
                />
              </label>
              <p className="media-hint">
                JPEG, PNG, WebP or AVIF · up to 5 MB.
              </p>
              {value.posterUrl && (
                <div className="media-attachment">
                  <img src={value.posterUrl} alt="Selected video cover" />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Remove cover image"
                    onClick={() =>
                      setValue((v) => ({
                        ...v,
                        posterUrl: undefined,
                        posterStorageId: undefined,
                      }))
                    }
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>
            <div>
              <label className="form-label">
                English captions (optional)
                <input
                  className="input"
                  type="file"
                  accept=".vtt,text/vtt"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void upload(f, "captions");
                  }}
                />
              </label>
              <p className="media-hint">WebVTT (.vtt) · up to 1 MB.</p>
              {value.captionsUrl && (
                <div className="media-attachment">
                  <span>Caption file attached</span>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Remove captions"
                    onClick={() =>
                      setValue((v) => ({
                        ...v,
                        captionsUrl: undefined,
                        captionsStorageId: undefined,
                      }))
                    }
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
          {field(
            "Written transcript / visual description",
            "transcript",
            30000,
            true,
          )}
          <p className="media-hint">
            Describe the steps and important visual details. Add a transcript or
            captions before publishing.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="form-label">
              Display order
              <input
                className="input"
                type="number"
                min={0}
                max={9999}
                step={1}
                required
                value={value.order}
                onChange={(e) => change("order", e.target.valueAsNumber)}
              />
            </label>
            <label className="form-label">
              Visibility
              <select
                className="input"
                value={value.status}
                onChange={(e) =>
                  change("status", e.target.value as TutorialVideo["status"])
                }
              >
                <option value="draft">Draft — admin only</option>
                <option value="published">
                  Published — visible on website
                </option>
                {value.status === "archived" && (
                  <option value="archived">Archived</option>
                )}
              </select>
            </label>
          </div>
        </fieldset>
        {uploading && (
          <div className="upload-progress" role="status">
            <span>
              <Upload size={16} />{" "}
              {uploading === "poster"
                ? "Uploading cover…"
                : progress === 100
                  ? "Finishing upload…"
                  : `Uploading ${uploading}… ${progress}%`}
            </span>
            <progress max={100} value={progress} />
            {uploading !== "poster" && (
              <button
                className="text-link"
                type="button"
                onClick={() => controller.current?.abort()}
              >
                Cancel upload
              </button>
            )}
          </div>
        )}
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <div className="video-editor-actions">
          <p>
            Published changes appear immediately. Closing without saving keeps
            the last saved version.
          </p>
          <button
            type="button"
            className="btn btn-outline"
            disabled={saving}
            onClick={close}
          >
            Cancel
          </button>
          <button
            className="btn"
            type="submit"
            disabled={busy || !value.videoUrl}
          >
            {saving
              ? "Saving…"
              : value.status === "published"
                ? "Publish tutorial"
                : "Save draft"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
