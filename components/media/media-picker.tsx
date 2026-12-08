"use client";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Image as ImageIcon } from "lucide-react";
import { Modal } from "@/components/ui";
export type PickedImage = { mediaId: string; url: string; alt: string };
export function MediaPicker({
  onSelect,
  onClose,
}: {
  onSelect: (image: PickedImage) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const page = useQuery(api.media.published, { limit: 48 });
  const images = page?.filter(
    (row) =>
      row.kind === "image" &&
      row.title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <Modal title="Choose from media library" onClose={onClose} wide>
      <div className="media-picker">
        <label className="form-label">
          Search images
          <input
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title"
          />
        </label>
        {!page ? (
          <p role="status">Loading images…</p>
        ) : !images?.length ? (
          <p>
            No published images found. Upload and publish one in the Media
            Library first.
          </p>
        ) : (
          <div className="media-picker-grid">
            {images.map((row) => (
              <button
                key={row.id}
                className="media-picker-card"
                onClick={() => {
                  onSelect({
                    mediaId: row.id,
                    url: row.url,
                    alt: row.alt,
                  });
                  onClose();
                }}
              >
                <span className="media-picker-art">
                  {row.thumbnailUrl ? (
                    <img src={row.thumbnailUrl} alt="" loading="lazy" />
                  ) : (
                    <ImageIcon size={30} />
                  )}
                </span>
                <span>{row.title}</span>
              </button>
            ))}
          </div>
        )}
        <p className="media-hint">
          Showing up to 48 published assets. Use the Media Library to manage the
          full collection.
        </p>
      </div>
    </Modal>
  );
}
