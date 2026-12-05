"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  Search,
  Sparkles,
  Layers,
  Ruler,
  Droplets,
  Heart,
  Waves,
  Check,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { SiteShell } from "./site-shell";
import { Reveal } from "./motion";
import { Modal, EmptyState } from "./ui";
import { NailIllustration } from "./nail-illustration";
import { guides, type Guide } from "@/lib/tutorials";
import { TutorialFilms } from "./tutorial-films";
const icons = {
  prep: Sparkles,
  glue: Droplets,
  tabs: Layers,
  removal: Waves,
  sizing: Ruler,
  care: Heart,
};
function GuideArt({ guide }: { guide: Guide }) {
  const Icon = icons[guide.id as keyof typeof icons];
  return (
    <div className={`guide-art guide-art-${guide.id}`}>
      <span className="guide-orbit" />
      <NailIllustration single={guide.id !== "sizing"} />
      <span className="guide-tool">
        <Icon size={35} strokeWidth={1} />
      </span>
      <span className="guide-art-label">GLAZEE / {guide.id.toUpperCase()}</span>
    </div>
  );
}
function GuideReader({
  guide,
  onClose,
}: {
  guide: Guide;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [complete, setComplete] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step, complete]);
  return (
    <Modal title={guide.title} onClose={onClose} wide>
      <div className="guide-reader">
        <GuideArt guide={guide} />
        <div className="reader-copy">
          {complete ? (
            <>
              <span className="reader-check">
                <Check size={27} />
              </span>
              <h3 ref={heading} tabIndex={-1}>
                You’ve got this.
              </h3>
              <p>
                You’ve finished {guide.title.toLowerCase()}. Keep your kit’s
                instructions nearby when you put the guide into practice.
              </p>
              <button className="btn" onClick={onClose}>
                Back to the studio
              </button>
            </>
          ) : (
            <>
              <p className="studio-kicker">
                STEP {step + 1} OF {guide.steps.length}
              </p>
              <div
                className="reader-progress"
                role="progressbar"
                aria-label="Guide progress"
                aria-valuemin={0}
                aria-valuemax={guide.steps.length}
                aria-valuenow={step + 1}
              >
                <span
                  style={{
                    width: `${((step + 1) / guide.steps.length) * 100}%`,
                  }}
                />
              </div>
              <div key={step} className="step-stage">
                <h3 ref={heading} tabIndex={-1}>
                  {guide.steps[step].title}
                </h3>
                <p>{guide.steps[step].copy}</p>
              </div>
              <div className="reader-controls">
                <button
                  className="icon-btn"
                  aria-label="Previous step"
                  disabled={step === 0}
                  onClick={() => setStep((s) => s - 1)}
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  className="btn"
                  onClick={() =>
                    step === guide.steps.length - 1
                      ? setComplete(true)
                      : setStep((s) => s + 1)
                  }
                >
                  {step === guide.steps.length - 1
                    ? "Finish guide"
                    : "Next step"}
                  <ChevronRight size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
export function TutorialStudio() {
  const [topic, setTopic] = useState("All guides");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Guide | null>(null);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    search.current?.focus({ preventScroll: true });
  }, []);
  const filtered = guides.filter(
    (g) =>
      (topic === "All guides" || g.topic === topic) &&
      `${g.title} ${g.intro} ${g.topic}`
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  return (
    <SiteShell>
      <main id="main" className="tutorial-studio studio-wrap">
        <section className="tutorial-intro">
          <div>
            <p className="studio-kicker">THE GLAZEE PLAYBOOK</p>
            <h1>
              Good nails.
              <br />
              <em>Great technique.</em>
            </h1>
            <p>
              Your first set or your next obsession. A little know-how makes the
              whole ritual feel effortless.
            </p>
            <label className="tutorial-search">
              <Search size={19} />
              <span className="sr-only">Search tutorials</span>
              <input
                ref={search}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What would you like to learn?"
                type="search"
              />
            </label>
          </div>
          <div className="tutorial-intro-art">
            <Image
              src="/images/new-arrival.jpg"
              alt="A close look at a pink Glazee manicure"
              fill
              priority
              sizes="(max-width: 700px) 100vw, 48vw"
              className="object-cover"
            />
            <span className="intro-art-tag">
              <BookOpen size={16} /> YOUR AT-HOME NAIL STUDIO
            </span>
            <span className="intro-spark">✳</span>
          </div>
        </section>
        <div className="tutorial-index-bar">
          <span>01 / FIND YOUR RITUAL</span>
          <p>Small details. Beautiful results.</p>
          <a href="#guide-heading">
            Explore the playbook <ChevronRight size={15} />
          </a>
        </div>
        <div className="tutorial-filter-bar">
          <div className="filter-pills" aria-label="Tutorial topics">
            {["All guides", "Prep & fit", "Application", "Aftercare"].map(
              (t) => (
                <button
                  key={t}
                  aria-pressed={topic === t}
                  onClick={() => setTopic(t)}
                >
                  {t === "All guides" ? "All lessons" : t}
                </button>
              ),
            )}
          </div>
        </div>
        <TutorialFilms topic={topic} query={query} onGuide={setActive} />
        <section className="tutorial-library" aria-labelledby="guide-heading">
          <div className="section-heading">
            <div>
              <p className="studio-kicker">
                A LITTLE GUIDANCE, A LOT OF CONFIDENCE
              </p>
              <h2 id="guide-heading">
                Make it <em>second nature.</em>
              </h2>
            </div>
            <span className="result-count" aria-live="polite">
              {filtered.length} guides
            </span>
          </div>
          {filtered.length ? (
            <div className="guide-grid">
              {filtered.map((g, i) => (
                <Reveal
                  as="article"
                  delay={(i % 3) * 70}
                  className="guide-card"
                  key={g.id}
                  id={g.id === "sizing" ? "sizing" : undefined}
                >
                  <button
                    className="guide-cover"
                    aria-label={`Open ${g.title} guide`}
                    onClick={() => setActive(g)}
                  >
                    <GuideArt guide={g} />
                    <span className="guide-start">
                      <BookOpen size={17} /> Open guide
                    </span>
                  </button>
                  <div className="guide-card-copy">
                    <p className="studio-kicker">
                      {g.topic} <span>· {g.steps.length} steps</span>
                    </p>
                    <h3>
                      <button onClick={() => setActive(g)}>{g.title}</button>
                    </h3>
                    <p>{g.intro}</p>
                    <button className="text-link" onClick={() => setActive(g)}>
                      Learn the ritual <span>+</span>
                    </button>
                  </div>
                </Reveal>
              ))}
            </div>
          ) : (
            <EmptyState title="Let’s try another search">
              <p>No guides match your search. Try “glue”, “fit”, or “care”.</p>
              <button
                className="btn mt-6"
                onClick={() => {
                  setQuery("");
                  setTopic("All guides");
                  search.current?.focus({ preventScroll: true });
                }}
              >
                Show all guides
              </button>
            </EmptyState>
          )}
        </section>
        <section className="tutorial-help">
          <Sparkles size={32} strokeWidth={1} />
          <div>
            <p className="studio-kicker">LET’S MAKE IT PERSONAL</p>
            <h2>
              A little help, <em>on hand.</em>
            </h2>
            <p>
              Find your fit and get to know your set at a complimentary trial.
            </p>
          </div>
          <Link className="btn" href="/booking">
            Book your fitting
          </Link>
        </section>
      </main>
      {active && (
        <GuideReader
          key={active.id}
          guide={active}
          onClose={() => setActive(null)}
        />
      )}
    </SiteShell>
  );
}
