"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Camera,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
  Mail,
} from "lucide-react";
import { useStore } from "./store-provider";
import { Modal, ErrorMessage, errorText } from "./ui";
import { resolveCart } from "@/lib/commerce";
import { Reveal } from "./motion";

const links = [
  ["Home", "/"],
  ["Shop", "/shop"],
  ["About", "/about"],
  ["Tutorial", "/tutorial"],
  ["Book a Trial", "/booking"],
];
export function SiteShell({ children }: { children: ReactNode }) {
  const { catalog, cart, error } = useStore();
  const path = usePathname();
  const isShop = path === "/shop";
  const isCart = path === "/cart";
  const navigationLinks = links;
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const count = resolveCart(cart, catalog.products).reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  useEffect(() => {
    const handle = () => setScrolled(window.scrollY > 40);
    handle();
    window.addEventListener("scroll", handle, { passive: true });
    return () => window.removeEventListener("scroll", handle);
  }, []);
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <nav
        aria-label="Main navigation"
        className={`studio-nav fixed left-0 top-0 z-50 w-full ${isCart ? "cart-navigation" : ""}`}
      >
        <div
          className={`bg-sage px-3 py-2 text-center text-white ${isCart ? "text-[11px] font-semibold tracking-[.16em] sm:text-xs" : isShop ? "text-[10px] font-medium uppercase tracking-[.2em] sm:text-xs" : "text-xs font-medium tracking-wider sm:text-sm"}`}
        >
          {catalog.settings.announcement}
        </div>
        <div
          className={`transition-all duration-300 ${scrolled ? "border-b border-line/40 bg-surface/85 py-3 shadow-sm backdrop-blur-xl" : "bg-paper/95 py-5"}`}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <button
              className="icon-btn md:hidden"
              aria-label="Open navigation"
              aria-expanded={mobile}
              onClick={() => setMobile(true)}
            >
              <Menu size={24} />
            </button>
            <Link href="/" className="brand-logo" aria-label="Glazee home">
              glazee<span aria-hidden="true">✳</span>
            </Link>
            <div className="hidden items-center gap-6 md:flex lg:gap-10">
              {navigationLinks.map(([name, href]) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                  className={
                    "nav-link " +
                    (isShop
                      ? `text-xs uppercase tracking-[.2em] transition hover:text-sage ${path === href ? "text-sage" : ""}`
                      : isCart
                        ? "text-sm font-normal tracking-normal transition-colors hover:text-sage"
                        : "text-sm font-medium uppercase tracking-widest transition-colors hover:text-sage")
                  }
                >
                  {name}
                </Link>
              ))}
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <button
                className="icon-btn"
                aria-label="Search products"
                onClick={() => setSearch(true)}
              >
                <Search size={20} />
              </button>
              <Link
                className="icon-btn hidden sm:inline-flex"
                href="/admin"
                aria-label="Studio account"
              >
                <User size={20} />
              </Link>
              <Link
                className="icon-btn relative"
                href="/cart"
                aria-label={`Open cart, ${count} items`}
              >
                <ShoppingBag size={20} />
                <span
                  key={count}
                  className={`${count ? "cart-count " : ""}absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] text-white`}
                >
                  {count}
                </span>
              </Link>
            </div>
          </div>
        </div>
      </nav>
      {error && (
        <div className="wrap pt-36">
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}
      {children}
      <Footer cart={isCart} />
      {mobile && (
        <Modal title="Glazee" onClose={() => setMobile(false)} drawer>
          <div className="grid">
            {navigationLinks.map(([name, href], index) => (
              <Link
                key={href}
                href={href}
                data-autofocus={index === 0 ? "true" : undefined}
                onClick={() => setMobile(false)}
                className="border-b border-line py-5 text-2xl hover:text-sage"
              >
                {name}
              </Link>
            ))}
            <Link href="/admin" className="mt-8 text-lg">
              Studio account
            </Link>
          </div>
        </Modal>
      )}
      {search && <SearchDialog onClose={() => setSearch(false)} />}
    </>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const { catalog } = useStore();
  const [query, setQuery] = useState("");
  const results = catalog.products.filter((p) =>
    `${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <Modal title="Find your next set" onClose={onClose}>
      <label className="form-label">
        Search the collection
        <input
          className="field"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try pearl, mood, sage…"
        />
      </label>
      <div className="mt-6 max-h-80 overflow-y-auto">
        {results.length ? (
          results.slice(0, 8).map((p) => (
            <Link
              key={p.id}
              href={`/shop?product=${encodeURIComponent(p.slug)}`}
              onClick={onClose}
              className="flex items-center justify-between border-b border-line py-4 hover:text-sage"
            >
              <span className="text-xl">{p.name}</span>
              <span className="text-sm text-muted">{p.category}</span>
            </Link>
          ))
        ) : (
          <p className="py-8 text-muted">
            No sets match “{query}”. Try another name or category.
          </p>
        )}
      </div>
    </Modal>
  );
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const sync = () =>
      setDark(document.documentElement.dataset.theme === "dark");
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "glazee-theme") return;
      document.documentElement.dataset.theme =
        event.newValue === "dark" ? "dark" : "light";
      sync();
    };
    try {
      const saved = localStorage.getItem("glazee-theme") === "dark";
      setDark(saved);
      document.documentElement.dataset.theme = saved ? "dark" : "light";
    } catch {
      /* Keep the reference light theme when storage is unavailable. */
    }
    window.addEventListener("glazee-theme-change", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("glazee-theme-change", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("glazee-theme", next ? "dark" : "light");
    } catch {
      /* The theme still applies for this visit. */
    }
    window.dispatchEvent(new Event("glazee-theme-change"));
  };
  return (
    <button
      className="icon-btn"
      aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
      onClick={toggle}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
function Footer({ cart = false }: { cart?: boolean }) {
  const { subscribe, mode, notify } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <footer
      className={`border-t border-line/60 bg-paper pb-10 pt-20 ${cart ? "cart-footer" : ""}`}
      id="footer"
    >
      <Reveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-6">
            <Link
              href="/"
              className={
                cart
                  ? "footer-brand text-4xl font-normal tracking-normal"
                  : "footer-brand font-serif text-3xl font-semibold tracking-tighter"
              }
            >
              {cart ? "Glazee." : "GLAZEE"}
            </Link>
            <p
              className={`max-w-xs text-sm text-ink/70 ${cart ? "leading-6" : "leading-relaxed"}`}
            >
              {cart
                ? "Press-on nails, considered carefully. Your at-home ritual, elevated."
                : "Premium handcrafted press-on nails for the modern aesthetic. Redefining your nail care ritual with elegance and ease."}
            </p>
            <div className="flex gap-3">
              <a
                href="/booking"
                aria-label="Contact the studio"
                className="icon-btn bg-surface text-sage"
              >
                <Camera size={18} />
              </a>
              <Link
                href="/booking"
                aria-label="Get in touch"
                className="icon-btn bg-surface text-sage"
              >
                <Mail size={18} />
              </Link>
              <ThemeToggle />
            </div>
          </div>
          <div>
            <h3
              className={`mb-6 font-semibold uppercase ${cart ? "text-xs tracking-[.18em]" : "text-sm tracking-widest"}`}
            >
              {cart ? "Explore" : "Shop"}
            </h3>
            <ul className="space-y-4 text-sm text-ink/70">
              {[
                ["All Collections", "/shop"],
                ["New Arrivals", "/shop?category=New%20Arrival"],
                ["Best Sellers", "/shop?category=Best%20Sellers"],
                ["Sizing Kit", "/tutorial#sizing"],
              ].map(([name, href]) => (
                <li key={name}>
                  <Link href={href} className="hover:text-sage">
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3
              className={`mb-6 font-semibold uppercase ${cart ? "text-xs tracking-[.18em]" : "text-sm tracking-widest"}`}
            >
              {cart ? "Help" : "Support"}
            </h3>
            <ul className="space-y-4 text-sm text-ink/70">
              {[
                ["How to Apply", "/tutorial"],
                ["Shipping Policy", "/policies#shipping"],
                ["Returns & Refunds", "/policies#returns"],
                ["FAQs", "/#faq"],
              ].map(([name, href]) => (
                <li key={name}>
                  <Link href={href} className="hover:text-sage">
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3
              className={`mb-6 font-semibold uppercase ${cart ? "text-xs tracking-[.18em]" : "text-sm tracking-widest"}`}
            >
              {cart ? "Stay glossy" : "Newsletter"}
            </h3>
            <p
              className={`mb-6 text-sm text-ink/70 ${cart ? "leading-6" : ""}`}
            >
              {cart
                ? "Notes on beauty, rituals, and new drops."
                : "Join our mailing list for exclusive launches and styling tips."}
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const email = String(new FormData(form).get("email"));
                setBusy(true);
                setError("");
                try {
                  await subscribe(email);
                  notify(
                    mode === "demo"
                      ? "Demo subscription saved for this visit."
                      : "You’re on the list. Stay glossy.",
                  );
                  form.reset();
                } catch (error) {
                  setError(errorText(error));
                } finally {
                  setBusy(false);
                }
              }}
              className="relative"
            >
              <label className="sr-only" htmlFor="newsletter-email">
                Email address
              </label>
              <input
                required
                id="newsletter-email"
                className="field rounded-full bg-surface pr-14"
                name="email"
                type="email"
                placeholder="Your email address"
                maxLength={254}
              />
              <button
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-sage text-white hover:bg-ink"
                aria-label="Subscribe to newsletter"
                disabled={busy}
              >
                <Mail size={16} />
              </button>
            </form>
            {error && (
              <div className="mt-3">
                <ErrorMessage>{error}</ErrorMessage>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-4 border-t border-line/40 pt-10 text-xs font-medium uppercase tracking-widest text-ink/50 md:flex-row">
          <p>© 2026 Glazee Nails. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-6">
            <Link href="/policies#privacy" className="hover:text-sage">
              Privacy Policy
            </Link>
            <Link href="/policies#terms" className="hover:text-sage">
              Terms of Service
            </Link>
            <Link href="/admin" className="hover:text-sage">
              Studio console
            </Link>
          </div>
        </div>
      </Reveal>
    </footer>
  );
}
