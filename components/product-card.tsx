"use client";
import Image from "next/image";
import { useState } from "react";
import { Heart, ImageOff, Minus, Plus, Eye } from "lucide-react";
import type { Product } from "@/lib/types";
import { money } from "@/lib/commerce";
import { useStore } from "./store-provider";
import { Modal } from "./ui";
import { Reveal } from "./motion";
import { NailIllustration } from "./nail-illustration";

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
        <div className="product-placeholder">
          <NailIllustration colors={product.colors} />
          <span>Studio colour study</span>
        </div>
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
      delay={(index % 4) * 60}
      className={`product-tile group ${home ? "product-tile-home" : ""}`}
    >
      <div className="product-media">
        <button
          className="product-view"
          aria-label={`View ${product.name}`}
          onClick={() => onOpen(product)}
        >
          <ProductArt product={product} className="product-cover" home={home} />
          {product.images[1] && (
            <Image
              src={product.images[1].url}
              alt={product.images[1].alt || `${product.name}, alternate view`}
              fill
              sizes="(max-width:639px) 50vw,25vw"
              className="product-alternate object-cover"
              unoptimized={product.images[1].url.startsWith("data:")}
            />
          )}
        </button>
        <span className="product-label">
          {unavailable ? "Sold out" : product.tag || "The studio edit"}
        </span>
        <button
          aria-label={`${saved ? "Remove" : "Wishlist"} ${product.name}`}
          aria-pressed={saved}
          onClick={() => toggleWishlist(product.id)}
          className={`product-heart ${saved ? "is-saved" : ""}`}
        >
          <Heart
            key={String(saved)}
            className={saved ? "heart-saved" : ""}
            size={18}
            fill={saved ? "currentColor" : "none"}
          />
        </button>
        <button
          className="product-peek"
          onClick={() => onOpen(product)}
          aria-label={`Quick view ${product.name}`}
        >
          <Eye size={16} /> Quick view
        </button>
      </div>
      <div className="product-info">
        <p className="product-category">{product.category}</p>
        <div className="product-title-row">
          <h2>
            <button onClick={() => onOpen(product)}>{product.name}</button>
          </h2>
          <span className="product-price">{money(product.price)}</span>
        </div>
        <div className="product-bottom">
          <div className="colour-dots" aria-label="Collection colour palette">
            {product.colors.slice(0, 3).map((color, i) => (
              <span key={i} style={{ background: color }} />
            ))}
          </div>
          <button
            className="product-add"
            disabled={unavailable || !ready}
            onClick={() => addToCart(product)}
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus size={15} />
            {unavailable ? "Sold out" : "Add to bag"}
          </button>
        </div>
      </div>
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
