"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Sparkles, Diamond, Layers, Plus, Minus } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { ProductCard, QuickView } from "@/components/product-card";
import { AccordionPanel, Reveal } from "@/components/motion";
import { NailIllustration } from "@/components/nail-illustration";
import { EmptyState } from "@/components/ui";
import { useStore } from "@/components/store-provider";
import type { Product } from "@/lib/types";

const questions = [
  [
    "New to press-ons? Start here.",
    "Find your fit, prepare your natural nails, then apply with tabs or glue following the adhesive instructions. Our illustrated guides walk you through each step.",
  ],
  [
    "Adhesive tabs or nail glue?",
    "Tabs make changing your look simple; glue is an alternative for a firmer hold. Choose the method that suits your plans and follow the instructions supplied with your adhesive.",
  ],
  [
    "How do I find my size?",
    "Compare each tip with your natural nail before applying adhesive. It should sit sidewall to sidewall without overlapping the skin. Our sizing guide explains the fit check.",
  ],
  [
    "Can I wear my set again?",
    "Careful removal and storage help keep your press-ons ready for another outing. Never pull them off; use the removal method recommended for your adhesive.",
  ],
];
export default function Home() {
  const { catalog, ready } = useStore();
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<Product | null>(null);
  const [faq, setFaq] = useState<number | null>(0);
  const sorted = [
    ...catalog.products.filter((p) => p.featured),
    ...catalog.products.filter((p) => !p.featured),
  ];
  const products = sorted
    .filter((p) => category === "All" || p.category === category)
    .slice(0, 8);
  return (
    <SiteShell>
      <main id="main" className="new-home">
        <section className="future-hero studio-wrap">
          <div className="hero-editorial">
            <p className="studio-kicker">
              <span /> THE ART OF A LITTLE EXTRA
            </p>
            <h1>
              {catalog.settings.heroTitle || "Your next"}
              <br />
              <em>{catalog.settings.heroAccent || "obsession."}</em>
              <br />
              {catalog.settings.heroTail || "On hand."}
            </h1>
            <p className="hero-description">
              {catalog.settings.heroDescription ||
                "Tiny canvases. Endless possibilities. Meet handcrafted press-ons that make every gesture a little more you."}
            </p>
            <div className="hero-actions">
              <Link href="/shop" className="btn">
                Explore the collection
              </Link>
              <Link href="/tutorial" className="text-link">
                Find your ritual <Sparkles size={15} />
              </Link>
            </div>
            <div className="hero-footnote">
              <span className="little-orbit">g.</span>
              <p>
                Made for your mood.
                <br />
                <strong>Styled by you.</strong>
              </p>
            </div>
          </div>
          <div className="hero-composition">
            <div className="orbital-ring ring-one" />
            <div className="orbital-ring ring-two" />
            <div className="hero-photo">
              <Image
                src={catalog.settings.heroMediaUrl || "/images/new-arrival.jpg"}
                alt="Glazee featured manicure"
                fill
                priority
                sizes="(max-width:767px) 100vw,50vw"
                className="object-cover"
              />
              <span className="photo-caption">THE GLAZEE STATE OF MIND</span>
            </div>
            <div className="floating-label">
              <Sparkles size={20} />
              <span>
                Small detail.
                <br />
                <strong>Main character energy.</strong>
              </span>
            </div>
            <Link href="/tutorial#sizing" className="orbit-link">
              Your perfect
              <br />
              <strong>fit starts here</strong>
              <span>✳</span>
            </Link>
            <span className="vertical-note">
              HANDCRAFTED · CONSIDERED · YOURS
            </span>
          </div>
        </section>
        <div className="studio-values">
          <span>
            <Diamond size={17} /> Art at your fingertips
          </span>
          <span>
            <Layers size={17} /> A set for every mood
          </span>
          <Link href="/tutorial">
            <Sparkles size={17} /> Your ritual, made simple
          </Link>
        </div>
        <section className="studio-section studio-wrap" id="collection">
          <Reveal className="section-heading">
            <div>
              <p className="studio-kicker">CURRENT CRUSHES</p>
              <h2>
                The good <em>kind of extra.</em>
              </h2>
            </div>
            <Link href="/shop" className="text-link">
              Shop the full edit
            </Link>
          </Reveal>
          <div
            className="filter-pills"
            aria-label="Featured product categories"
          >
            {["All", ...catalog.categories.map((c) => c.name)].map((name) => (
              <button
                key={name}
                aria-pressed={category === name}
                onClick={() => setCategory(name)}
              >
                {name}
              </button>
            ))}
          </div>
          {!ready ? (
            <p className="collection-loading" role="status">
              Curating your collection…
            </p>
          ) : products.length ? (
            <div className="editorial-products">
              {products.map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  index={i}
                  home
                  onOpen={setSelected}
                />
              ))}
            </div>
          ) : (
            <EmptyState title="A new mood is on its way">
              <button className="btn mt-5" onClick={() => setCategory("All")}>
                Explore all sets
              </button>
            </EmptyState>
          )}
        </section>
        <section className="mood-editorial studio-wrap">
          <Reveal className="mood-photo">
            <Image
              src="/images/season.jpg"
              alt="Glossy dark nail art with tortoiseshell details"
              fill
              sizes="(max-width:767px)100vw,45vw"
              className="object-cover"
            />
            <span>THE AFTER-HOURS EDIT</span>
          </Reveal>
          <Reveal className="mood-copy">
            <p className="studio-kicker">MORE THAN A MANICURE</p>
            <h2>
              Change your nails.
              <br />
              <em>Keep your edge.</em>
            </h2>
            <p>
              A soft neutral today. A little drama tomorrow. Discover considered
              colours and expressive details, without committing to one version
              of you.
            </p>
            <div className="mood-tags">
              {catalog.categories.slice(0, 3).map((c) => (
                <Link
                  href={`/shop?category=${encodeURIComponent(c.name)}`}
                  key={c.id}
                >
                  {c.name}
                </Link>
              ))}
            </div>
            <Link href="/shop" className="btn">
              Discover your next mood
            </Link>
          </Reveal>
        </section>
        {catalog.posts.length > 0 && (
          <section className="studio-wrap moodboard-section">
            <Reveal className="section-heading">
              <div>
                <p className="studio-kicker">THE STUDIO MOODBOARD</p>
                <h2>
                  A little <em>inspiration.</em>
                </h2>
              </div>
            </Reveal>
            <div className="moodboard-grid">
              {catalog.posts.map((post, i) => (
                <Reveal as="article" key={post.id} delay={(i % 4) * 60}>
                  <div className="moodboard-image">
                    <Image
                      src={post.image}
                      alt={`${post.name} nail inspiration`}
                      fill
                      sizes="(max-width:767px)50vw,25vw"
                      className="object-cover"
                      unoptimized={post.image.startsWith("data:")}
                    />
                  </div>
                  <h3>{post.name}</h3>
                  <p>{post.caption}</p>
                </Reveal>
              ))}
            </div>
          </section>
        )}
        <section className="ritual-preview studio-wrap">
          <div className="ritual-art">
            <NailIllustration />
            <span className="ritual-spark">✳</span>
          </div>
          <Reveal className="ritual-copy">
            <p className="studio-kicker">THE GLAZEE PLAYBOOK</p>
            <h2>
              Your nails.
              <br />
              <em>Your little ritual.</em>
            </h2>
            <p>
              From your first fit check to the final press. Get to know your set
              with clear, step-by-step guides.
            </p>
            <ol>
              <li>
                <span>01</span> Find your fit
              </li>
              <li>
                <span>02</span> Prep, apply, press
              </li>
              <li>
                <span>03</span> Remove gently. Re-love.
              </li>
            </ol>
            <Link href="/tutorial" className="btn">
              Enter the tutorial studio
            </Link>
          </Reveal>
        </section>
        <section className="studio-faq studio-wrap">
          <div>
            <p className="studio-kicker">A FEW GOOD QUESTIONS</p>
            <h2>
              Let’s clear
              <br />
              <em>things up.</em>
            </h2>
            <Link href="/booking" className="text-link">
              Need a hand? Book a fitting
            </Link>
          </div>
          <div>
            {questions.map(([q, a], i) => (
              <article key={q}>
                <h3>
                  <button
                    aria-expanded={faq === i}
                    aria-controls={`home-faq-${i}`}
                    onClick={() => setFaq(faq === i ? null : i)}
                  >
                    {q}
                    {faq === i ? <Minus size={18} /> : <Plus size={18} />}
                  </button>
                </h3>
                <AccordionPanel id={`home-faq-${i}`} open={faq === i}>
                  <p>{a}</p>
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
