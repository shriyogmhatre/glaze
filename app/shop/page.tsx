"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Sparkles } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { ProductCard, QuickView } from "@/components/product-card";
import { useStore } from "@/components/store-provider";
import { EmptyState } from "@/components/ui";
import { Reveal } from "@/components/motion";
import type { Product } from "@/lib/types";

export default function ShopPage() {
  return (
    <Suspense
      fallback={<div className="wrap page-main">Loading the collection…</div>}
    >
      <Shop />
    </Suspense>
  );
}
function Shop() {
  const params = useSearchParams();
  const { catalog, ready } = useStore();
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<Product | null>(null);
  useEffect(() => {
    setCategory(params.get("category") || "All");
  }, [params]);
  useEffect(() => {
    const slug = params.get("product");
    if (slug)
      setSelected(catalog.products.find((p) => p.slug === slug) ?? null);
  }, [params, catalog.products]);
  const products = catalog.products.filter(
    (p) => (category === "All" || p.category === category) && !p.featured,
  );
  const displayed = [
    ...products,
    ...catalog.products.filter(
      (p) => p.featured && (category === "All" || p.category === category),
    ),
  ];
  return (
    <SiteShell>
      <main id="main" className="wrap page-main">
        <Reveal className="mb-12">
          <p className="eyebrow mb-5 flex items-center gap-2 font-normal tracking-[.3em]">
            <Sparkles size={14} />
            Glazee / Collection 01
          </p>
          <h1 className="text-6xl leading-[.88] sm:text-8xl">Our Collection</h1>
          <p className="mt-7 text-xl text-muted">
            Handcrafted press-on nails for every mood
          </p>
        </Reveal>
        <nav
          aria-label="Product categories"
          className="mb-12 flex gap-3 overflow-x-auto pb-2"
        >
          {["All", ...catalog.categories.map((c) => c.name)].map((name) => (
            <button
              key={name}
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
              className={`whitespace-nowrap rounded-full border px-5 py-3 text-sm transition ${category === name ? "border-sage bg-sage text-white" : "border-line text-muted hover:border-sage hover:text-ink"}`}
            >
              {name}
            </button>
          ))}
        </nav>
        {!ready ? (
          <p className="py-12 text-muted" role="status">
            Loading the collection…
          </p>
        ) : displayed.length ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {displayed.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                onOpen={setSelected}
              />
            ))}
          </div>
        ) : (
          <EmptyState title="A new edit is coming">
            <p>There are no published sets in this category yet.</p>
            <button onClick={() => setCategory("All")} className="btn mt-6">
              Explore all sets
            </button>
          </EmptyState>
        )}
      </main>
      {selected && (
        <QuickView
          key={selected.id}
          product={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </SiteShell>
  );
}
