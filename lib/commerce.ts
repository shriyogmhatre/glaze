import type { CartItem, Offer, Product } from "./types.ts";

export const money = (amount: number) => `₹ ${amount.toLocaleString("en-IN")}`;
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];
export function validateImage(file: { type: string; size: number }) {
  if (!IMAGE_TYPES.includes(file.type))
    return "Choose a JPEG, PNG, WebP, or AVIF image.";
  if (file.size > MAX_IMAGE_BYTES) return "Each image must be 5 MB or smaller.";
  if (!file.size) return "This image is empty.";
  return null;
}
export function resolveCart(items: CartItem[], products: Product[]) {
  return items.flatMap((item) => {
    const product = products.find(
      (p) => p.id === item.productId && p.status === "active",
    );
    return product && product.stock > 0
      ? [{ product, quantity: Math.min(item.quantity, product.stock) }]
      : [];
  });
}
export function orderTotals(subtotal: number, percent = 0) {
  const discount = Math.round(
    (subtotal * Math.max(0, Math.min(100, percent))) / 100,
  );
  const shipping = subtotal === 0 || subtotal - discount >= 999 ? 0 : 99;
  return {
    subtotal,
    discount,
    shipping,
    total: subtotal - discount + shipping,
  };
}
export function validOffer(offer: Offer, today: string) {
  return (
    offer.active &&
    offer.expires >= today &&
    offer.percent > 0 &&
    offer.percent <= 100
  );
}
export function indiaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
