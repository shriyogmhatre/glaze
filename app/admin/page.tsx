"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  Archive,
  CalendarDays,
  ExternalLink,
  Menu,
  Package,
  Pencil,
  Percent,
  Plus,
  Settings,
  Star,
  Tag,
  Film,
  Images,
} from "lucide-react";
import {
  DemoAdmin,
  ConnectedAdmin,
  type AdminService,
} from "@/components/admin-service";
import { ProductForm, EntityForm, type Entity } from "@/components/admin-forms";
import { useStore } from "@/components/store-provider";
import { ThemeToggle } from "@/components/site-shell";
import { EmptyState, ErrorMessage, Modal, errorText } from "@/components/ui";
import { money, indiaToday, validOffer } from "@/lib/commerce";
import type { Product } from "@/lib/types";
import { AdminTutorials } from "@/components/admin-tutorials";
import { MediaPicker } from "@/components/media/media-picker";

const sections = [
  { name: "Products", icon: Package },
  { name: "Categories", icon: Tag },
  { name: "Offers & Sales", icon: Percent },
  { name: "Celebrity Posts", icon: Star },
  { name: "Tutorials", icon: Film },
  { name: "Bookings", icon: CalendarDays },
  { name: "Store settings", icon: Settings },
];
export default function AdminPage() {
  const { mode } = useStore();
  return mode === "demo" ? (
    <DemoAdmin>{(service) => <Admin service={service} />}</DemoAdmin>
  ) : (
    <ConnectedAdmin>{(service) => <Admin service={service} />}</ConnectedAdmin>
  );
}
function Admin({ service }: { service: AdminService }) {
  const { mode, notify } = useStore();
  const { data } = service;
  const [section, setSection] = useState("Products");
  const [mobile, setMobile] = useState(false);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [entity, setEntity] = useState<Entity | null>(null);
  const [archive, setArchive] = useState<Product | null>(null);
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [heroImage, setHeroImage] = useState({
    mediaId: data.settings.heroMediaId,
    url: data.settings.heroMediaUrl,
  });
  const [heroPicker, setHeroPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const products = data.products.filter(
    (p) =>
      (showArchived || p.status !== "archived") &&
      `${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase()),
  );
  const activeOffers = data.offers.filter((o) =>
    validOffer(o, indiaToday()),
  ).length;
  async function act(callback: () => Promise<void>, message: string) {
    setBusy(true);
    setError("");
    try {
      await callback();
      notify(message);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  function add() {
    if (section === "Products") setEditing("new");
    if (section === "Categories") setEntity({ kind: "category" });
    if (section === "Offers & Sales") setEntity({ kind: "offer" });
    if (section === "Celebrity Posts") setEntity({ kind: "post" });
  }
  const navigation = (
    <>
      <p className="mb-2 px-3 text-[10px] uppercase tracking-[.22em] text-muted">
        Workspace
      </p>
      <h2 className="mb-7 px-3 text-2xl font-normal tracking-normal">
        Overview
      </h2>
      <nav aria-label="Admin sections" className="space-y-1">
        <Link
          href="/admin/media"
          className="flex w-full items-center gap-3 rounded-r-full border-l-4 border-transparent px-3 py-3 text-left text-[15px] leading-normal transition hover:bg-sage/10"
        >
          <Images size={18} /> Media Library
        </Link>
        {sections.map(({ name, icon: Icon }) => (
          <button
            key={name}
            onClick={() => {
              setSection(name);
              setMobile(false);
              setError("");
            }}
            aria-current={section === name ? "page" : undefined}
            className={`flex w-full items-center gap-3 rounded-r-full border-l-4 px-3 py-3 text-left text-[15px] leading-normal transition ${section === name ? "border-gold bg-sage text-white" : "border-transparent hover:bg-sage/10"}`}
          >
            <Icon size={18} />
            {name}
          </button>
        ))}
      </nav>
      <div className="mt-auto rounded-[30px] border border-surface bg-surface/65 p-4">
        <p className="mb-2 text-xs text-muted">Store status</p>
        <p className="flex items-center gap-2 text-sm">
          <span
            className={`h-2 w-2 rounded-full ${data.settings.acceptingBookings ? "bg-sage" : "bg-gold"}`}
          />
          {data.settings.acceptingBookings
            ? "Accepting bookings"
            : "Bookings paused"}
        </p>
      </div>
    </>
  );
  return (
    <div className="admin-page min-h-screen bg-paper text-ink">
      <a href="#admin-main" className="skip-link">
        Skip to console
      </a>
      <header className="sticky top-0 z-30 flex h-[74px] items-center justify-between border-b border-line bg-surface px-5 sm:px-8 lg:px-10">
        <div className="flex items-center gap-3">
          <button
            className="icon-btn lg:hidden"
            aria-label="Open admin navigation"
            onClick={() => setMobile(true)}
          >
            <Menu size={21} />
          </button>
          <Link
            href="/"
            className="relative h-10 w-10 overflow-hidden rounded-full border border-gold/60"
            aria-label="Glazee home"
          >
            <Image
              src="/images/glazee-artwork.jpg"
              alt="Glazee emblem"
              fill
              sizes="40px"
              className="object-cover"
            />
          </Link>
          <div>
            <p className="text-xl font-semibold leading-none tracking-wide">
              Glazee <span className="text-sage">Admin</span>
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[.24em] text-muted">
              Studio console
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="icon-btn" aria-label="View storefront">
            <ExternalLink size={17} />
          </Link>
          <ThemeToggle />
          {service.user}
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-[74px] hidden h-[calc(100dvh-74px)] w-[240px] shrink-0 flex-col border-r border-line bg-paper p-5 lg:flex">
          {navigation}
        </aside>
        <main id="admin-main" className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
          {mode === "demo" && (
            <p className="mb-7 rounded-2xl border border-gold/35 bg-gold/10 px-4 py-3 text-sm text-muted">
              <strong className="font-semibold text-ink">Local demo.</strong>{" "}
              Products, photos, and bookings are saved in this browser. Connect
              Convex to give your client a shared, secure CMS.
            </p>
          )}
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="mb-2 text-[11px] uppercase tracking-[.2em] text-muted">
                Glazee / {section}
              </p>
              <h1
                key={section}
                className="page-title-enter text-4xl leading-none sm:text-5xl"
              >
                {section}
              </h1>
            </div>
            {!["Bookings", "Store settings", "Tutorials"].includes(section) && (
              <button
                className="btn text-sm normal-case tracking-normal"
                disabled={!service.ready}
                onClick={add}
              >
                <Plus size={17} />
                {section === "Products"
                  ? "Add New Product"
                  : section === "Categories"
                    ? "Add Category"
                    : section === "Celebrity Posts"
                      ? "Add Post"
                      : "Create Offer"}
              </button>
            )}
          </div>
          {section !== "Tutorials" && (
            <div className="mb-7 grid grid-cols-2 gap-3 xl:grid-cols-4 sm:gap-5">
              {[
                {
                  label: "Total Products",
                  value: data.products.filter((p) => p.status !== "archived")
                    .length,
                  note: "In your catalogue",
                },
                {
                  label: "Active Offers",
                  value: activeOffers,
                  note: "Available to customers",
                },
                {
                  label: "This Month’s Bookings",
                  value: data.bookings.filter(
                    (b) =>
                      b.date.startsWith(indiaToday().slice(0, 7)) &&
                      b.status !== "cancelled",
                  ).length,
                  note: "Trial appointments",
                },
                {
                  label: "Pending Bookings",
                  value: data.bookings.filter((b) => b.status === "pending")
                    .length,
                  note: "Needs attention",
                },
              ].map((stat, index) => (
                <div
                  key={stat.label}
                  className={`rounded-[32px] border p-5 ${index === 0 ? "border-sage bg-sage text-white" : "border-line bg-surface"}`}
                >
                  <p
                    className={`mb-5 text-xs ${index === 0 ? "text-white/75" : "text-muted"}`}
                  >
                    {stat.label}
                  </p>
                  <p className="text-4xl">
                    {String(stat.value).padStart(2, "0")}
                  </p>
                  <p
                    className={`mt-1 text-xs ${index === 0 ? "text-white/60" : "text-muted"}`}
                  >
                    {stat.note}
                  </p>
                </div>
              ))}
            </div>
          )}
          {error && (
            <div className="mb-6">
              <ErrorMessage>{error}</ErrorMessage>
            </div>
          )}
          {!service.ready ? (
            <p className="py-16" role="status">
              Loading your studio…
            </p>
          ) : section === "Tutorials" ? (
            <AdminTutorials imageUpload={service.upload} />
          ) : section === "Products" ? (
            <div className="overflow-hidden rounded-[32px] border border-line bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line/40 px-5 py-5">
                <h2 className="text-2xl">Product catalogue</h2>
                <span className="text-xs text-muted">
                  {products.length} of {data.products.length} products
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-5 px-5 py-4">
                <label className="form-label min-w-0 flex-1">
                  <span className="sr-only">Search catalogue</span>
                  <input
                    autoFocus
                    className="field max-w-sm"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search products…"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm text-muted">
                  <input
                    type="checkbox"
                    checked={showArchived}
                    onChange={(e) => setShowArchived(e.target.checked)}
                    className="accent-[#828e75]"
                  />
                  Show archived
                </label>
              </div>
              <div className="overflow-x-auto">
                <table className="admin-table min-w-[710px]">
                  <thead>
                    <tr>
                      {[
                        "Image",
                        "Name",
                        "Category",
                        "Price",
                        "Stock",
                        "Status",
                        "Actions",
                      ].map((heading) => (
                        <th key={heading} scope="col">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div className="relative h-11 w-11 overflow-hidden rounded-full bg-paper">
                            {product.images[0] ? (
                              <Image
                                src={product.images[0].url}
                                alt={product.name}
                                fill
                                sizes="44px"
                                className="object-cover"
                                unoptimized={product.images[0].url.startsWith(
                                  "data:",
                                )}
                              />
                            ) : (
                              <Package className="m-3 h-5 w-5 text-sage" />
                            )}
                          </div>
                        </td>
                        <td className="text-lg">{product.name}</td>
                        <td className="text-muted">{product.category}</td>
                        <td className="whitespace-nowrap font-medium text-[#9a7943]">
                          {money(product.price)}
                        </td>
                        <td>{product.stock}</td>
                        <td>
                          <span
                            className={`badge ${product.status !== "active" ? "badge-muted" : product.stock < 8 ? "badge-warning" : ""}`}
                          >
                            {product.status === "draft"
                              ? "Draft"
                              : product.status === "archived"
                                ? "Archived"
                                : product.stock === 0
                                  ? "Sold out"
                                  : product.stock < 8
                                    ? "Low stock"
                                    : "Active"}
                          </span>
                        </td>
                        <td>
                          <div className="flex gap-1">
                            <button
                              className="icon-btn text-sage"
                              aria-label={`Edit ${product.name}`}
                              onClick={() => setEditing(product)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              className="icon-btn text-[#a17b71]"
                              aria-label={`Archive ${product.name}`}
                              disabled={product.status === "archived" || busy}
                              onClick={() => setArchive(product)}
                            >
                              <Archive size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!products.length && (
                <div className="p-8 text-center text-muted">
                  {query
                    ? "No products match your search."
                    : "No products yet. Add your first set to get started."}
                </div>
              )}
              {!data.products.length && !data.categories.length && (
                <button
                  className="btn m-5"
                  disabled={busy}
                  onClick={() =>
                    void act(service.seed, "Reference sample catalogue added.")
                  }
                >
                  Load reference sample content
                </button>
              )}
            </div>
          ) : section === "Categories" ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data.categories.map((category) => (
                <article className="panel" key={category.id}>
                  <div className="relative mb-5 aspect-[1.6] overflow-hidden rounded-2xl">
                    <Image
                      src={category.image}
                      alt={category.name}
                      fill
                      sizes="400px"
                      className="object-cover"
                      unoptimized={category.image.startsWith("data:")}
                    />
                  </div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-2xl">{category.name}</h2>
                      <p className="mt-1 text-sm text-muted">
                        {category.subtitle}
                      </p>
                      <p className="mt-3 text-sm text-sage">
                        {
                          data.products.filter(
                            (p) =>
                              p.category === category.name &&
                              p.status !== "archived",
                          ).length
                        }{" "}
                        products
                      </p>
                    </div>
                    <button
                      className="icon-btn"
                      aria-label={`Edit ${category.name}`}
                      onClick={() =>
                        setEntity({ kind: "category", value: category })
                      }
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                </article>
              ))}
              {!data.categories.length && (
                <EmptyState title="Create your first category">
                  <p>Categories organize your shop and home page.</p>
                </EmptyState>
              )}
            </div>
          ) : section === "Offers & Sales" ? (
            <div className="overflow-x-auto rounded-[32px] border border-line bg-surface">
              <table className="admin-table min-w-[570px]">
                <thead>
                  <tr>
                    {["Code", "Discount", "Expires", "Status", "Actions"].map(
                      (h) => (
                        <th key={h}>{h}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {data.offers.map((offer) => (
                    <tr key={offer.id}>
                      <td className="text-lg font-semibold">{offer.code}</td>
                      <td>{offer.percent}%</td>
                      <td>{offer.expires}</td>
                      <td>
                        <span
                          className={`badge ${validOffer(offer, indiaToday()) ? "" : "badge-muted"}`}
                        >
                          {validOffer(offer, indiaToday())
                            ? "Active"
                            : "Inactive / expired"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="icon-btn"
                          aria-label={`Edit ${offer.code}`}
                          onClick={() =>
                            setEntity({ kind: "offer", value: offer })
                          }
                        >
                          <Pencil size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data.offers.length && (
                <p className="p-8 text-muted">
                  Create an offer for customers to use in their cart.
                </p>
              )}
            </div>
          ) : section === "Celebrity Posts" ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data.posts.map((post) => (
                <article key={post.id} className="panel">
                  <div className="relative mb-5 aspect-[.9] overflow-hidden rounded-2xl">
                    <Image
                      src={post.image}
                      alt={`${post.name} nail look`}
                      fill
                      sizes="400px"
                      className="object-cover"
                      unoptimized={post.image.startsWith("data:")}
                    />
                  </div>
                  <div className="flex justify-between gap-3">
                    <div>
                      <h2 className="text-2xl">{post.name}</h2>
                      <p className="text-sage">{post.handle}</p>
                      <p className="mt-2 text-sm text-muted">{post.caption}</p>
                    </div>
                    <button
                      className="icon-btn"
                      aria-label={`Edit ${post.name}`}
                      onClick={() => setEntity({ kind: "post", value: post })}
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                </article>
              ))}
              {!data.posts.length && (
                <EmptyState title="Your community, curated">
                  <p>
                    Add an image and a name to feature a look on the home page.
                  </p>
                </EmptyState>
              )}
            </div>
          ) : section === "Bookings" ? (
            data.bookings.length ? (
              <div className="overflow-x-auto rounded-[32px] border border-line bg-surface">
                <table className="admin-table min-w-[730px]">
                  <thead>
                    <tr>
                      {[
                        "Date",
                        "Time",
                        "Customer",
                        "Contact",
                        "Notes",
                        "Status",
                      ].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...data.bookings]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((booking) => (
                        <tr key={booking.id}>
                          <td className="whitespace-nowrap">{booking.date}</td>
                          <td className="whitespace-nowrap">{booking.time}</td>
                          <td>{booking.name}</td>
                          <td>
                            <a
                              href={`mailto:${booking.email}`}
                              className="hover:underline"
                            >
                              {booking.email}
                            </a>
                            <p className="text-muted">{booking.phone}</p>
                          </td>
                          <td className="max-w-52">{booking.notes || "—"}</td>
                          <td>
                            <label
                              className="sr-only"
                              htmlFor={`booking-${booking.id}`}
                            >
                              Status for {booking.name}
                            </label>
                            <select
                              className="field text-sm"
                              id={`booking-${booking.id}`}
                              value={booking.status}
                              disabled={busy}
                              onChange={(e) =>
                                void act(
                                  () =>
                                    service.updateBooking(
                                      booking.id,
                                      e.target.value as typeof booking.status,
                                    ),
                                  "Booking updated.",
                                )
                              }
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="A little room for lovely moments">
                <p>
                  Trial requests will appear here with the customer’s details.
                </p>
                <Link className="btn mt-6" href="/booking">
                  Preview booking page
                </Link>
              </EmptyState>
            )
          ) : (
            <form
              className="panel max-w-2xl space-y-6"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                void act(
                  () =>
                    service.saveSettings({
                      announcement: String(form.get("announcement")).trim(),
                      acceptingBookings: form.get("acceptingBookings") === "on",
                      heroTitle: String(form.get("heroTitle") ?? "").trim(),
                      heroAccent: String(form.get("heroAccent") ?? "").trim(),
                      heroTail: String(form.get("heroTail") ?? "").trim(),
                      heroDescription: String(
                        form.get("heroDescription") ?? "",
                      ).trim(),
                      heroMediaId: heroImage.mediaId,
                      heroMediaUrl: heroImage.url,
                    }),
                  "Store settings saved.",
                );
              }}
            >
              <h2 className="text-3xl">The finishing touches</h2>
              <div className="space-y-4 border-b border-line pb-6">
                <h3 className="text-2xl">Homepage hero</h3>
                <p className="text-sm text-muted">
                  Update the words and choose a published image while keeping
                  the current layout.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="form-label">
                    First line
                    <input
                      className="field"
                      name="heroTitle"
                      maxLength={80}
                      required
                      defaultValue={data.settings.heroTitle || "Your next"}
                    />
                  </label>
                  <label className="form-label">
                    Highlighted line
                    <input
                      className="field"
                      name="heroAccent"
                      maxLength={80}
                      required
                      defaultValue={data.settings.heroAccent || "obsession."}
                    />
                  </label>
                </div>
                <label className="form-label">
                  Last line
                  <input
                    className="field"
                    name="heroTail"
                    maxLength={80}
                    required
                    defaultValue={data.settings.heroTail || "On hand."}
                  />
                </label>
                <label className="form-label">
                  Introduction
                  <textarea
                    className="field"
                    name="heroDescription"
                    maxLength={300}
                    required
                    defaultValue={
                      data.settings.heroDescription ||
                      "Tiny canvases. Endless possibilities. Meet handcrafted press-ons that make every gesture a little more you."
                    }
                  />
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setHeroPicker(true)}
                    disabled={mode !== "live"}
                  >
                    Choose hero image
                  </button>
                  {heroImage.url && (
                    <img
                      src={heroImage.url}
                      alt="Selected homepage hero"
                      className="h-16 w-24 rounded-lg object-cover"
                    />
                  )}
                  {heroImage.mediaId && (
                    <button
                      type="button"
                      className="text-link"
                      onClick={() =>
                        setHeroImage({ mediaId: undefined, url: undefined })
                      }
                    >
                      Use original image
                    </button>
                  )}
                </div>
                {mode === "demo" && (
                  <p className="text-xs text-muted">
                    Connect Convex and R2 to choose a shared hero image.
                  </p>
                )}
              </div>
              <label className="form-label">
                Announcement bar
                <input
                  autoFocus
                  className="field"
                  name="announcement"
                  required
                  maxLength={240}
                  defaultValue={data.settings.announcement}
                />
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="acceptingBookings"
                  defaultChecked={data.settings.acceptingBookings}
                  className="h-4 w-4 accent-[#828e75]"
                />
                Accept trial bookings
              </label>
              <button className="btn" disabled={busy}>
                {busy ? "Saving…" : "Save settings"}
              </button>
            </form>
          )}
        </main>
      </div>
      {mobile && (
        <Modal
          title="Studio navigation"
          onClose={() => setMobile(false)}
          drawer
        >
          <div className="flex min-h-[65vh] flex-col">{navigation}</div>
        </Modal>
      )}
      {heroPicker && (
        <MediaPicker
          onClose={() => setHeroPicker(false)}
          onSelect={(image) =>
            setHeroImage({ mediaId: image.mediaId, url: image.url })
          }
        />
      )}
      {editing && (
        <ProductForm
          product={editing === "new" ? undefined : editing}
          service={service}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            notify("Product saved. Its status controls storefront visibility.");
          }}
        />
      )}
      {entity && (
        <EntityForm
          entity={entity}
          service={service}
          onClose={() => setEntity(null)}
          onSaved={() => {
            setEntity(null);
            notify("Changes saved to your store.");
          }}
        />
      )}
      {archive && (
        <Modal
          title="Archive product?"
          onClose={() => {
            if (!busy) setArchive(null);
          }}
        >
          <p className="text-lg">
            {archive.name} will be hidden from the storefront. You can restore
            it by editing its status.
          </p>
          {error && (
            <div className="mt-5">
              <ErrorMessage>{error}</ErrorMessage>
            </div>
          )}
          <div className="mt-7 flex justify-end gap-3">
            <button
              className="btn btn-outline"
              disabled={busy}
              onClick={() => setArchive(null)}
            >
              Cancel
            </button>
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                void act(async () => {
                  await service.archiveProduct(archive.id);
                  setArchive(null);
                }, "Product archived.")
              }
            >
              {busy ? "Archiving…" : "Archive product"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
