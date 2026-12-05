export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const DEMO_VIDEO_BYTES = 10 * 1024 * 1024;
export const MAX_CAPTION_BYTES = 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4", "video/webm"];
export type TutorialVideo = {
  id: string;
  title: string;
  summary: string;
  topic: "Prep & fit" | "Application" | "Aftercare";
  relatedGuideId: string;
  transcript: string;
  order: number;
  status: "draft" | "published" | "archived";
  videoStorageId?: string;
  videoName: string;
  duration: number;
  videoUrl: string;
  posterStorageId?: string;
  posterUrl?: string;
  captionsStorageId?: string;
  captionsUrl?: string;
};
export type TutorialInput = Omit<TutorialVideo, "id">;
export type MediaKind = "video" | "captions";
export type UploadedMedia = { url: string; storageId?: string };
export function durationLabel(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}
export function validateVideo(file: Pick<File, "type" | "size">, demo = false) {
  const max = demo ? DEMO_VIDEO_BYTES : MAX_VIDEO_BYTES;
  if (!VIDEO_TYPES.includes(file.type) || file.size < 1 || file.size > max)
    throw new Error(`Choose an MP4 or WebM video up to ${demo ? 10 : 100} MB.`);
}
export async function inspectVideo(
  file: File,
  demo: boolean,
  signal?: AbortSignal,
) {
  validateVideo(file, demo);
  return new Promise<number>((resolve, reject) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    let settled = false;
    const abort = () => finish("Upload cancelled.");
    const finish = (error?: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      const duration = video.duration;
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      error ? reject(new Error(error)) : resolve(duration);
    };
    const timer = setTimeout(
      () =>
        finish("This video could not be read. Try exporting it as H.264 MP4."),
      15000,
    );
    video.preload = "metadata";
    video.onloadedmetadata = () =>
      finish(
        !Number.isFinite(video.duration) || video.duration <= 0
          ? "Choose a video with a valid duration."
          : undefined,
      );
    video.onerror = () =>
      finish(
        "This video format cannot be played in your browser. Try an H.264 MP4 export.",
      );
    video.src = url;
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
  });
}
export async function prepareCaptions(file: File) {
  if (
    !file.name.toLowerCase().endsWith(".vtt") ||
    !file.size ||
    file.size > MAX_CAPTION_BYTES
  )
    throw new Error("Choose a WebVTT (.vtt) caption file up to 1 MB.");
  if (!/^\uFEFF?WEBVTT(?:[ \t].*)?(?:\r?\n|$)/.test(await file.text()))
    throw new Error(
      "The caption file must start with WEBVTT. Export captions in WebVTT format.",
    );
  return new File([file], file.name, { type: "text/vtt" });
}
export function uploadBinary(
  url: string,
  file: File,
  signal: AbortSignal,
  progress: (value: number) => void,
) {
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const cleanup = () => signal.removeEventListener("abort", abort);
    xhr.open("POST", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.timeout = 600000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      cleanup();
      try {
        if (xhr.status < 200 || xhr.status >= 300) throw new Error();
        const result = JSON.parse(xhr.responseText);
        if (!result.storageId) throw new Error();
        resolve(result.storageId);
      } catch {
        reject(
          new Error("Upload failed. Check your connection and try again."),
        );
      }
    };
    xhr.onerror = xhr.ontimeout = () => {
      cleanup();
      reject(
        new Error("Upload interrupted. Check your connection and try again."),
      );
    };
    xhr.onabort = () => {
      cleanup();
      reject(new DOMException("Upload cancelled.", "AbortError"));
    };
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      cleanup();
      reject(new DOMException("Upload cancelled.", "AbortError"));
    } else xhr.send(file);
  });
}
export function readDemoMedia(
  file: File,
  signal: AbortSignal,
  progress: (value: number) => void,
) {
  return new Promise<UploadedMedia>((resolve, reject) => {
    const reader = new FileReader();
    const abort = () => reader.abort();
    const cleanup = () => signal.removeEventListener("abort", abort);
    reader.onload = () => {
      cleanup();
      resolve({ url: String(reader.result) });
    };
    reader.onerror = () => {
      cleanup();
      reject(new Error("Could not read this file. Try again."));
    };
    reader.onabort = () => {
      cleanup();
      reject(new DOMException("Upload cancelled.", "AbortError"));
    };
    reader.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((e.loaded / e.total) * 100));
    };
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      cleanup();
      reject(new DOMException("Upload cancelled.", "AbortError"));
    } else reader.readAsDataURL(file);
  });
}
