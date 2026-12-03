"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Sparkles,
  Star,
  Pause,
  Play,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import {
  AccordionPanel,
  Crossfade,
  HeroBackdrop,
  Reveal,
} from "@/components/motion";
import { SiteShell } from "@/components/site-shell";
import { ProductCard, QuickView } from "@/components/product-card";
import { useStore } from "@/components/store-provider";
import type { Product } from "@/lib/types";

const slides = [
  {
    eyebrow: "The new ritual",
    title: "Wear art.\nOwn it.",
    copy: "Salon-worthy sets, made for your everyday moments.",
    background: "linear-gradient(135deg,#68745e,#a5af99,#e7e1d3)",
  },
  {
    eyebrow: "Soft power",
    title: "A little\nmore you.",
    copy: "Quietly expressive nails for beautifully considered days.",
    background: "linear-gradient(135deg,#8d8477,#c9bca9,#f0e5d7)",
  },
  {
    eyebrow: "Made to glow",
    title: "Your hands,\ncurated.",
    copy: "Press on a feeling. Keep it for up to two weeks.",
    background: "linear-gradient(135deg,#4c5148,#8e997f,#d8d6c4)",
  },
];
const reviews = [
  {
    quote:
      "The fit is immaculate and the finish looks like I just left a beautiful salon. Glazee has completely changed my getting-ready ritual.",
    name: "Ishita Verma",
  },
  {
    quote:
      "Pearl Bliss is my third set. They are so easy to apply, incredibly chic, and somehow make every outfit feel intentional.",
    name: "Naina Shah",
  },
  {
    quote:
      "A tiny luxury that lasts. The packaging, the detail, the little gold file — every part feels deeply considered.",
    name: "Kavya Menon",
  },
];
const faqs = [
  [
    "How long do press-ons last?",
    "With the included prep and a little care, Glazee sets can last up to two weeks. For a shorter wear, use our adhesive tabs.",
  ],
  [
    "How do I apply them?",
    "Prep, size, press. Each set includes a mini file, buffer, alcohol wipe, and application guide for a seamless fit.",
  ],
  [
    "Can I reuse my set?",
    "Yes — gently remove and store your nails in their tray. Sets applied with tabs are especially easy to reuse.",
  ],
  [
    "How do I find my perfect size?",
    "Order our sizing kit once, then keep your five-number fit on hand for every future order.",
  ],
  [
    "Do you ship across India?",
    "We do. Enjoy free shipping on orders above ₹999, with tracking shared as soon as your parcel leaves our studio.",
  ],
];
export default function Home() {
  const { catalog } = useStore();
  const [slide, setSlide] = useState(0);
  const [review, setReview] = useState(0);
  const [question, setQuestion] = useState<string | null>(faqs[0][0]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const interacting = hovered || focused;
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (
      paused ||
      interacting ||
      reduceMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let interval: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      clearInterval(interval);
      if (!document.hidden)
        interval = setInterval(
          () => setSlide((index) => (index + 1) % slides.length),
          6500,
        );
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused, interacting, reduceMotion]);
  function changeSlide(direction: number) {
    setPaused(true);
    setSlide((index) => (index + direction + slides.length) % slides.length);
  }
  const current = slides[slide];
  const featured = catalog.products.filter((p) => p.featured);
  return (
    <SiteShell>
      <main id="main" className="overflow-hidden">
        <section
          className="relative mx-auto max-w-[1440px] px-4 pb-24 pt-32 sm:px-8 lg:px-12 lg:pt-40"
          aria-label="The new ritual"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocusCapture={() => setFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setFocused(false);
          }}
        >
          <div
            className="relative min-h-[560px] overflow-hidden rounded-[36px] shadow-[0_24px_80px_-34px_rgba(61,65,57,.55)] transition-all duration-700 sm:min-h-[650px]"
            style={{ background: current.background }}
          >
            <HeroBackdrop value={slide} background={current.background} />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_25%,rgba(255,255,255,.45),transparent_25%),linear-gradient(120deg,transparent_40%,rgba(255,255,255,.16))]" />
            <div
              className="hero-art absolute bottom-0 right-[-8%] h-[86%] w-[62%] opacity-35 mix-blend-multiply sm:right-[2%] sm:w-[47%]"
              style={{
                animationPlayState:
                  paused || interacting ? "paused" : "running",
              }}
            >
              <Image
                src="/images/glazee-artwork.jpg"
                alt="Glazee editorial nail art texture"
                fill
                sizes="(max-width: 639px) 62vw, 47vw"
                priority
                className="object-cover"
              />
            </div>
            <div className="hero-copy relative z-10 flex min-h-[560px] max-w-xl flex-col justify-center px-8 py-16 sm:min-h-[650px] sm:px-16 lg:px-24">
              <Crossfade value={slide}>
                <p className="mb-6 text-xs font-semibold uppercase tracking-[.28em] text-white/75">
                  {current.eyebrow}
                </p>
                <h1 className="whitespace-pre-line text-7xl font-light leading-[.82] tracking-[-.06em] text-white sm:text-9xl">
                  {current.title}
                </h1>
                <p className="mt-8 max-w-xs text-lg leading-relaxed text-white/80">
                  {current.copy}
                </p>
              </Crossfade>
              <Link
                href="/shop"
                className="btn btn-light mt-10 w-fit text-xs tracking-[.18em]"
              >
                Shop now
              </Link>
            </div>
            <div className="absolute bottom-6 right-6 z-10 flex items-center gap-2 text-white sm:bottom-8 sm:right-12">
              <button
                className="icon-btn"
                aria-label="Previous slide"
                onClick={() => changeSlide(-1)}
              >
                <ChevronLeft />
              </button>
              <span className="text-xs tracking-widest">0{slide + 1} / 03</span>
              <button
                className="icon-btn"
                aria-label="Next slide"
                onClick={() => changeSlide(1)}
              >
                <ChevronRight />
              </button>
              {!reduceMotion && (
                <button
                  className="icon-btn ml-1"
                  aria-label={paused ? "Play slideshow" : "Pause slideshow"}
                  onClick={() => setPaused((value) => !value)}
                >
                  {paused ? <Play size={15} /> : <Pause size={15} />}
                </button>
              )}
            </div>
          </div>
        </section>
        <section
          className="mx-auto max-w-7xl px-4 pb-28 sm:px-8 lg:px-12"
          aria-labelledby="vibe-heading"
        >
          <Reveal className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-3">Curated for you</p>
              <h2 id="vibe-heading" className="section-title">
                Shop by vibe
              </h2>
            </div>
            <Link
              href="/shop"
              className="hidden text-sm font-semibold uppercase tracking-widest text-sage hover:text-ink sm:block"
            >
              View all
            </Link>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {catalog.categories.slice(0, 4).map((category, index) => (
              <Reveal key={category.id} delay={index * 65}>
                <Link
                  href={`/shop?category=${encodeURIComponent(category.name)}`}
                  className="group relative block h-96 w-full overflow-hidden rounded-[40px] bg-paper"
                >
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                    className="object-cover transition-transform duration-1000 group-hover:scale-110"
                    unoptimized={category.image.startsWith("data:")}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  <div className="absolute inset-0 flex flex-col justify-end p-8">
                    <div className="translate-y-4 transition-transform duration-500 group-focus-visible:translate-y-0 group-hover:translate-y-0">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-[.2em] text-gold opacity-0 transition group-focus-visible:opacity-100 group-hover:opacity-100">
                        {category.subtitle}
                      </p>
                      <h3 className="font-serif mb-1 text-3xl font-medium text-white drop-shadow-md">
                        {category.name}
                      </h3>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
        <section
          id="best-sellers"
          className="border-y border-line bg-surface/40 py-28"
          aria-labelledby="best-heading"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
            <Reveal className="mb-10 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-3">The edit</p>
                <h2 id="best-heading" className="section-title">
                  Best sellers
                </h2>
              </div>
              <span className="text-sm text-muted">Loved by 10,000+ hands</span>
            </Reveal>
            <div className="flex snap-x gap-5 overflow-x-auto pb-6 [scrollbar-width:none]">
              {featured.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  home
                  onOpen={setSelected}
                />
              ))}
            </div>
            {!featured.length && (
              <p className="py-10 text-muted">
                Our next edit is on its way. Explore the collection for more
                sets.
              </p>
            )}
          </div>
        </section>
        <section
          className="mx-auto max-w-7xl px-4 py-28 sm:px-8 lg:px-12"
          aria-labelledby="seen-heading"
        >
          <Reveal className="mb-10 flex items-end justify-between">
            <div>
              <p className="eyebrow mb-3">In good company</p>
              <h2 id="seen-heading" className="section-title">
                As seen on
              </h2>
            </div>
            <Sparkles className="text-gold" />
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {catalog.posts.map((post, index) => (
              <Reveal
                as="article"
                delay={(index % 4) * 65}
                key={post.id}
                className={`group ${index % 2 ? "lg:mt-12" : ""}`}
              >
                <div className="relative aspect-[.82] overflow-hidden rounded-[28px] bg-[#d9d4c7]">
                  <Image
                    src={post.image}
                    alt={`${post.name} nail look`}
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                    className="object-cover grayscale-[.25] transition duration-700 group-hover:scale-105 group-hover:grayscale-0"
                    unoptimized={post.image.startsWith("data:")}
                  />
                </div>
                <div className="flex justify-between gap-2 pt-4">
                  <div>
                    <h3 className="text-xl">{post.name}</h3>
                    <p className="text-sm text-sage">{post.handle}</p>
                  </div>
                  <span className="pt-1 text-right text-xs uppercase tracking-widest text-muted">
                    {post.caption}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
        <Reveal
          as="section"
          className="mx-auto max-w-7xl px-4 pb-28 sm:px-8 lg:px-12"
        >
          <div className="grid overflow-hidden rounded-[36px] bg-[#828e75] text-white lg:grid-cols-2">
            <div className="flex flex-col justify-center px-8 py-16 sm:px-16 lg:px-20">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[.25em] text-white/60">
                For every lovely reason
              </p>
              <h2 className="max-w-md text-6xl font-light leading-[.9] tracking-[-.05em]">
                Make it yours.
              </h2>
              <p className="mt-7 max-w-md text-lg leading-relaxed text-white/75">
                Custom sets & gift hampers crafted for every occasion, from the
                intimate to the unforgettable.
              </p>
              <Link
                href="/booking"
                className="btn btn-light mt-9 w-fit text-xs tracking-widest"
              >
                Explore custom
              </Link>
            </div>
            <div className="relative min-h-[340px] bg-[radial-gradient(ellipse_at_50%_30%,rgba(255,255,255,.55),transparent_26%),linear-gradient(135deg,#c6c2ae,#6f795f)]">
              <Image
                src="/images/glazee-artwork.jpg"
                alt="Glazee tactile logo artwork"
                fill
                sizes="(max-width:1023px) 100vw,50vw"
                className="object-cover opacity-30 mix-blend-multiply"
              />
            </div>
          </div>
        </Reveal>
        <section
          className="border-y border-line bg-surface/35 py-28"
          aria-labelledby="review-heading"
        >
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-8">
            <p className="eyebrow mb-3">Kind words</p>
            <h2 id="review-heading" className="section-title text-5xl">
              A ritual, re-loved.
            </h2>
            <div className="relative mt-12 min-h-[240px] rounded-[32px] bg-paper px-10 py-10 shadow-[0_18px_55px_-35px_rgba(61,65,57,.5)] sm:px-20">
              <div className="text-6xl leading-none text-sage">“</div>
              <Crossfade value={review} announce>
                <blockquote className="mx-auto max-w-2xl text-2xl italic leading-relaxed sm:text-3xl">
                  {reviews[review].quote}
                </blockquote>
                <p className="mt-7 text-sm font-semibold uppercase tracking-widest">
                  {reviews[review].name}{" "}
                  <span className="font-normal text-muted">
                    · Verified customer
                  </span>
                </p>
                <div
                  className="mt-5 flex justify-center gap-1 text-gold"
                  aria-label="5 out of 5 stars"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={14} fill="currentColor" />
                  ))}
                </div>
              </Crossfade>
              <button
                className="icon-btn absolute left-1 top-1/2 -translate-y-1/2 text-sage"
                aria-label="Previous review"
                onClick={() => setReview((index) => (index + 2) % 3)}
              >
                <ChevronLeft />
              </button>
              <button
                className="icon-btn absolute right-1 top-1/2 -translate-y-1/2 text-sage"
                aria-label="Next review"
                onClick={() => setReview((index) => (index + 1) % 3)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </section>
        <section
          id="faq"
          className="mx-auto max-w-3xl px-4 py-28 sm:px-8"
          aria-labelledby="faq-heading"
        >
          <p className="eyebrow mb-3">Need to know</p>
          <h2 id="faq-heading" className="section-title mb-10 text-5xl">
            Frequently asked
          </h2>
          <div className="divide-y divide-line">
            {faqs.map(([q, answer], index) => (
              <article key={q}>
                <h3>
                  <button
                    className="flex w-full items-center justify-between gap-4 py-6 text-left text-xl font-normal tracking-normal"
                    aria-expanded={question === q}
                    aria-controls={`faq-${index}`}
                    onClick={() => setQuestion(question === q ? null : q)}
                  >
                    {q}
                    {question === q ? (
                      <Minus size={19} className="shrink-0 text-sage" />
                    ) : (
                      <Plus size={19} className="shrink-0 text-sage" />
                    )}
                  </button>
                </h3>
                <AccordionPanel id={`faq-${index}`} open={question === q}>
                  <p className="max-w-2xl pb-6 pr-10 text-base leading-relaxed text-muted">
                    {answer}
                  </p>
                </AccordionPanel>
              </article>
            ))}
          </div>
        </section>
      </main>
      {selected && (
        <QuickView product={selected} onClose={() => setSelected(null)} />
      )}
    </SiteShell>
  );
}
