"use client";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useStore } from "./store-provider";
import {
  readDemoMedia,
  uploadBinary,
  type TutorialVideo,
  type TutorialInput,
  type MediaKind,
  type UploadedMedia,
} from "@/lib/tutorial-media";
import type { ReactNode } from "react";
export type TutorialService = {
  videos: TutorialVideo[] | undefined;
  demo: boolean;
  save: (value: TutorialInput, id?: string) => Promise<void>;
  setStatus: (id: string, status: "draft" | "archived") => Promise<void>;
  upload: (
    file: File,
    kind: MediaKind,
    signal: AbortSignal,
    progress: (value: number) => void,
  ) => Promise<UploadedMedia>;
};
export function TutorialAdminService({
  children,
}: {
  children: (value: TutorialService) => ReactNode;
}) {
  return useStore().mode === "demo" ? (
    <DemoService>{children}</DemoService>
  ) : (
    <ConnectedService>{children}</ConnectedService>
  );
}
function DemoService({
  children,
}: {
  children: (value: TutorialService) => ReactNode;
}) {
  const { dashboard, updateDemo, ready } = useStore();
  return children({
    demo: true,
    videos: ready ? (dashboard?.videos ?? []) : undefined,
    upload: (file, _kind, signal, progress) =>
      readDemoMedia(file, signal, progress),
    save: async (value, id) => {
      await updateDemo((current) => ({
        ...current,
        videos: id
          ? (current.videos ?? []).map((v) =>
              v.id === id ? { ...value, id } : v,
            )
          : [...(current.videos ?? []), { ...value, id: crypto.randomUUID() }],
      }));
    },
    setStatus: async (id, status) => {
      await updateDemo((current) => ({
        ...current,
        videos: (current.videos ?? []).map((v) =>
          v.id === id ? { ...v, status } : v,
        ),
      }));
    },
  });
}
function ConnectedService({
  children,
}: {
  children: (value: TutorialService) => ReactNode;
}) {
  const videos = useQuery(api.tutorials.adminList, {});
  const save = useMutation(api.tutorials.save);
  const setStatus = useMutation(api.tutorials.setStatus);
  const uploadUrl = useMutation(api.tutorials.uploadUrl);
  const register = useMutation(api.tutorials.registerMedia);
  return children({
    demo: false,
    videos,
    save: async (value, id) => {
      if (!value.videoStorageId)
        throw new Error("Upload a video before saving.");
      const {
        videoUrl: _videoUrl,
        posterUrl: _posterUrl,
        captionsUrl: _captionsUrl,
        videoStorageId,
        posterStorageId,
        captionsStorageId,
        ...fields
      } = value;
      await save({
        id: id as Id<"tutorials"> | undefined,
        tutorial: {
          ...fields,
          videoStorageId: videoStorageId as Id<"_storage">,
          posterStorageId: posterStorageId as Id<"_storage"> | undefined,
          captionsStorageId: captionsStorageId as Id<"_storage"> | undefined,
        },
      });
    },
    setStatus: async (id, status) => {
      await setStatus({ id: id as Id<"tutorials">, status });
    },
    upload: async (file, kind, signal, progress) => {
      const url = await uploadUrl({});
      if (signal.aborted)
        throw new DOMException("Upload cancelled.", "AbortError");
      const storageId = (await uploadBinary(
        url,
        file,
        signal,
        progress,
      )) as Id<"_storage">;
      const mediaUrl = await register({ storageId, kind });
      return { url: mediaUrl, storageId };
    },
  });
}
export function PublishedTutorials({
  children,
}: {
  children: (videos: TutorialVideo[] | undefined) => ReactNode;
}) {
  const { mode, dashboard, ready } = useStore();
  return mode === "demo" ? (
    children(
      ready
        ? (dashboard?.videos ?? [])
            .filter((v) => v.status === "published")
            .sort((a, b) => a.order - b.order)
        : undefined,
    )
  ) : (
    <ConnectedLibrary>{children}</ConnectedLibrary>
  );
}
function ConnectedLibrary({
  children,
}: {
  children: (videos: TutorialVideo[] | undefined) => ReactNode;
}) {
  return children(useQuery(api.tutorials.list, {}));
}
