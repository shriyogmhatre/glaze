"use client";
import Image from "next/image";
import { useState } from "react";
import { Heart, ImageOff, Minus, Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { money } from "@/lib/commerce";
import { useStore } from "./store-provider";
import { Modal } from "./ui";
import { Reveal } from "./motion";

export function ProductArt({
  product,
  className = "",
  home = false,
  imageIndex = 0,
}: {
  product: Product;
  className?: string;
  home?: boolean;
  imageIndex?: number;
}) {
  const [brokenUrl, setBrokenUrl] = useState("");
  const image = product.images[imageIndex] ?? product.images[0];
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(135deg,${product.colors.join(",")})`,
      }}
    >
      {image?.url && brokenUrl !== image.url ? (
        <Image
          src={image.url}
          alt={image.alt || product.name}
          fill
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
          className="object-cover transition-transform duration-700 group-hover:scale-110"
          unoptimized={image.url.startsWith("data:")}
          onError={() => setBrokenUrl(image.url)}
        />
      ) : image?.url ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-paper text-muted">
          <ImageOff size={32} />
          <span>Image unavailable</span>
        </div>
      ) : (
        <>
          <div className="absolute inset-5 rounded-[22px] border border-white/45 opacity-60" />
          <div className="absolute left-1/2 top-1/2 h-44 w-24 -translate-x-1/2 -translate-y-1/2 rotate-[-12deg] rounded-[48%_48%_42%_42%] border border-white/65 bg-white/20 shadow-[10px_14px_20px_rgba(61,65,57,.12)]" />
        </>
      )}
      {home && <span className="sr-only">Handcrafted press-on nails</span>}
    </div>
  );
}
export function ProductCard({
  product,
  home = false,
  onOpen,
  index = 0,
}: {
  product: Product;
  home?: boolean;
  onOpen: (product: Product) => void;
  index?: number;
}) {
  const { addToCart, wishlist, toggleWishlist, ready } = useStore();
  const saved = wishlist.includes(product.id);
  const unavailable = product.stock === 0;
  return (
    <Reveal
      as="article"
      delay={(index % 4) * 65}
      className={`group ${home ? "min-w-[230px] snap-start sm:min-w-[255px]" : ""}`}
    >
      <div className="relative">
        <button
          className="block w-full rounded-[28px] text-left shadow-sm transition duration-500 group-hover:-translate-y-1 group-hover:shadow-xl"
          aria-label={`View ${product.name}`}
          onClick={() => onOpen(product)}
        >
          <ProductArt
            product={product}
            className="aspect-[4/5] w-full rounded-[28px]"
            home={home}
          />
        </button>
        <span
          className={`pointer-events-none absolute left-4 top-4 max-w-[65%] rounded-full bg-white/80 px-3 py-1 text-[10px] uppercase text-[#3d4139] backdrop-blur-md ${home ? "font-semibold tracking-widest" : "font-normal tracking-[.18em]"}`}
        >
          {unavailable ? "Sold out" : product.tag || product.category}
        </span>
        <button
          aria-label={`${saved ? "Remove" : "Wishlist"} ${product.name}`}
          aria-pressed={saved}
          onClick={() => toggleWishlist(product.id)}
          className="absolute right-4 top-4 rounded-full bg-white/70 p-2.5 text-[#3d4139] shadow-sm transition hover:bg-white hover:text-red-400"
        >
          <Heart
            key={String(saved)}
            className={saved ? "heart-saved" : ""}
            size={18}
            fill={saved ? "currentColor" : "none"}
          />
        </button>
        <button
          disabled={unavailable || !ready}
          onClick={() => addToCart(product)}
          className={`quick-add absolute inset-x-4 bottom-4 flex translate-y-4 items-center justify-center gap-2 rounded-2xl bg-[#3d4139] py-3 text-xs font-semibold uppercase text-white opacity-0 transition hover:bg-[#828e75] group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 ${home ? "tracking-widest" : "tracking-[.16em]"}`}
        >
          <Plus size={16} />
          {home ? "Quick add" : "Add to cart"}
        </button>
      </div>
      {home ? (
        <>
          <div className="mt-5 px-1 text-center">
            <button
              onClick={() => onOpen(product)}
              className="font-serif text-lg font-medium tracking-tight transition hover:text-sage"
            >
              {product.name}
            </button>
            <p className="mt-1 text-sm font-medium text-sage">
              {money(product.price)}
            </p>
          </div>
          <button
            className="btn mt-4 w-full py-3 text-xs tracking-[.16em]"
            disabled={unavailable || !ready}
            onClick={() => addToCart(product)}
          >
            {unavailable ? "Sold out" : "Add to cart"}
          </button>
        </>
      ) : (
        <div className="flex items-start justify-between gap-3 px-1 pt-4">
          <div>
            <h2 className="text-2xl">
              <button
                onClick={() => onOpen(product)}
                className="text-left hover:text-sage"
              >
                {product.name}
              </button>
            </h2>
            <p className="mt-1 text-sm text-muted">{product.category}</p>
          </div>
          <p className="whitespace-nowrap pt-1 text-sm font-semibold text-sage">
            {money(product.price)}
          </p>
        </div>
      )}
    </Reveal>
  );
}
export function QuickView({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [image, setImage] = useState(0);
  const { addToCart, ready } = useStore();
  return (
    <Modal title="Quick view" drawer onClose={onClose}>
      <ProductArt
        key={image}
        product={product}
        imageIndex={image}
        className="product-image-enter aspect-[1.25] rounded-[28px]"
      />
      {product.images.length > 1 && (
        <div className="mt-3 flex gap-3">
          {product.images.map((item, index) => (
            <button
              key={item.url}
              aria-label={`View image ${index + 1}`}
              aria-pressed={image === index}
              className={`relative h-16 w-16 overflow-hidden rounded-xl border-2 ${image === index ? "border-sage" : "border-transparent"}`}
              onClick={() => setImage(index)}
            >
              <Image
                src={item.url}
                alt={item.alt}
                fill
                sizes="64px"
                className="object-cover"
                unoptimized={item.url.startsWith("data:")}
              />
            </button>
          ))}
        </div>
      )}
      <div className="pt-8">
        <p className="eyebrow mb-2">{product.category}</p>
        <div className="flex items-start justify-between gap-5">
          <h3 className="text-4xl">{product.name}</h3>
          <strong className="whitespace-nowrap pt-2 text-lg text-sage">
            {money(product.price)}
          </strong>
        </div>
        <p className="mt-5 leading-relaxed text-muted">{product.description}</p>
        <div className="mt-8 grid gap-6 border-y border-line py-6 sm:grid-cols-2">
          <div>
            <h4 className="mb-2 text-xl">Size guide</h4>
            <p className="text-sm text-muted">
              XS · S · M · L — every set includes 24 nails for a custom fit.
            </p>
          </div>
          <div>
            <h4 className="mb-2 text-xl">How to apply</h4>
            <ol className="space-y-1 text-sm text-muted">
              <li>1. Clean and shape nails.</li>
              <li>2. Match, peel, and press.</li>
              <li>3. Hold for 30 seconds.</li>
            </ol>
          </div>
        </div>
      </div>
      <div className="mt-8 flex items-center gap-4">
        <div className="flex items-center gap-3 rounded-full border border-line bg-surface px-2 py-1">
          <button
            className="icon-btn"
            aria-label="Decrease quantity"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => q - 1)}
          >
            <Minus size={15} />
          </button>
          <label className="sr-only" htmlFor="product-quantity">
            Quantity
          </label>
          <input
            id="product-quantity"
            className="w-9 bg-transparent text-center"
            type="number"
            min={1}
            max={product.stock || 1}
            value={quantity}
            onChange={(e) =>
              setQuantity(
                Math.max(
                  1,
                  Math.min(product.stock || 1, Number(e.target.value) || 1),
                ),
              )
            }
          />
          <button
            className="icon-btn"
            aria-label="Increase quantity"
            disabled={quantity >= product.stock}
            onClick={() => setQuantity((q) => q + 1)}
          >
            <Plus size={15} />
          </button>
        </div>
        <button
          className="btn flex-1"
          disabled={!ready || !product.stock}
          onClick={() => {
            addToCart(product, quantity);
            onClose();
          }}
        >
          {product.stock ? "Add to cart" : "Sold out"}
        </button>
      </div>
    </Modal>
  );
}
