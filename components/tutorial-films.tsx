"use client";
import { useState } from "react";
import { Play, ArrowUpRight, Film, RotateCcw } from "lucide-react";
import { PublishedTutorials } from "./tutorial-service";
import { Modal, ErrorMessage } from "./ui";
import { Reveal } from "./motion";
import { NailIllustration } from "./nail-illustration";
import { durationLabel, type TutorialVideo } from "@/lib/tutorial-media";
import { guides, type Guide } from "@/lib/tutorials";
export function TutorialFilms({
  topic,
  query,
  onGuide,
}: {
  topic: string;
  query: string;
  onGuide: (guide: Guide) => void;
}) {
  return (
    <PublishedTutorials>
      {(videos) => {
        if (videos === undefined)
          return (
            <p className="film-loading" role="status">
              Loading the film library…
            </p>
          );
        if (!videos.length) return null;
        const filtered = videos.filter(
          (v) =>
            (topic === "All guides" || v.topic === topic) &&
            `${v.title} ${v.summary} ${v.topic}`
              .toLowerCase()
              .includes(query.toLowerCase().trim()),
        );
        return <FilmLibrary videos={filtered} onGuide={onGuide} />;
      }}
    </PublishedTutorials>
  );
}
function FilmLibrary({
  videos,
  onGuide,
}: {
  videos: TutorialVideo[];
  onGuide: (guide: Guide) => void;
}) {
  const [active, setActive] = useState<TutorialVideo | null>(null);
  return (
    <section className="film-library" aria-labelledby="film-heading">
      <div className="section-heading">
        <div>
          <p className="studio-kicker">WATCH. LEARN. MAKE IT YOURS.</p>
          <h2 id="film-heading">
            The studio <em>sessions.</em>
          </h2>
        </div>
        <span className="result-count" aria-live="polite">
          {videos.length} {videos.length === 1 ? "film" : "films"}
        </span>
      </div>
      {!videos.length ? (
        <p className="film-no-results">
          No films match this search. Explore the written guides below or try
          another topic.
        </p>
      ) : (
        <div className="film-grid">
          {videos.map((video, i) => (
            <Reveal
              as="article"
              className="film-card"
              key={video.id}
              delay={(i % 3) * 60}
            >
              <button
                className="film-cover"
                onClick={() => setActive(video)}
                aria-label={`Play ${video.title}`}
              >
                {video.posterUrl ? (
                  <FilmPoster url={video.posterUrl} />
                ) : (
                  <div className="film-art">
                    <NailIllustration />
                    <span>GLAZEE / STUDIO SESSION</span>
                  </div>
                )}
                <span className="film-play">
                  <Play size={22} fill="currentColor" />
                </span>
                <span className="film-duration">
                  {durationLabel(video.duration)}
                </span>
              </button>
              <div className="film-copy">
                <p className="studio-kicker">{video.topic}</p>
                <h3>
                  <button onClick={() => setActive(video)}>
                    {video.title}
                  </button>
                </h3>
                <p>{video.summary}</p>
                <button className="text-link" onClick={() => setActive(video)}>
                  Watch the lesson <ArrowUpRight size={17} />
                </button>
              </div>
            </Reveal>
          ))}
        </div>
      )}
      {active && (
        <FilmPlayer
          video={active}
          onClose={() => setActive(null)}
          onGuide={(guide) => {
            setActive(null);
            onGuide(guide);
          }}
        />
      )}
    </section>
  );
}
function FilmPoster({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <div className="film-art">
      <Film size={45} />
      <span>STUDIO SESSION</span>
    </div>
  ) : (
    <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} />
  );
}
function FilmPlayer({
  video,
  onClose,
  onGuide,
}: {
  video: TutorialVideo;
  onClose: () => void;
  onGuide: (guide: Guide) => void;
}) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const guide = guides.find((g) => g.id === video.relatedGuideId);
  return (
    <Modal title={video.title} onClose={onClose} wide>
      <div className="film-player">
        <p className="studio-kicker">
          {video.topic} · {durationLabel(video.duration)}
        </p>
        <p>{video.summary}</p>
        <video
          key={attempt}
          src={video.videoUrl}
          poster={video.posterUrl}
          controls
          playsInline
          preload="metadata"
          crossOrigin="anonymous"
          tabIndex={0}
          data-autofocus
          aria-label={video.title}
          onError={() => setFailed(true)}
        >
          {video.captionsUrl && (
            <track
              kind="captions"
              label="English"
              srcLang="en"
              src={video.captionsUrl}
              default
            />
          )}
          Your browser does not support video playback.
        </video>
        {failed && (
          <div>
            <ErrorMessage>
              This video could not be loaded. Check your connection or use the
              written guide below.
            </ErrorMessage>
            <button
              className="text-link"
              onClick={() => {
                setFailed(false);
                setAttempt((v) => v + 1);
              }}
            >
              <RotateCcw size={16} /> Try video again
            </button>
          </div>
        )}
        {video.transcript && (
          <details className="film-transcript">
            <summary>Read the transcript & visual description</summary>
            <p>{video.transcript}</p>
          </details>
        )}
        {guide && (
          <button className="btn btn-outline" onClick={() => onGuide(guide)}>
            Open the step-by-step guide <ArrowUpRight size={17} />
          </button>
        )}
      </div>
    </Modal>
  );
}
