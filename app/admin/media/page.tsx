"use client";
import { ConnectedAdmin } from "@/components/admin-service";
import { MediaLibrary } from "@/components/media/media-library";
import { useStore } from "@/components/store-provider";
export default function MediaPage() {
  const { mode } = useStore();
  return mode === "demo" ? (
    <MediaLibrary />
  ) : (
    <ConnectedAdmin>{() => <MediaLibrary />}</ConnectedAdmin>
  );
}
