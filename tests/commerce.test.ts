import { describe, expect, it } from "vitest";
import {
  orderTotals,
  resolveCart,
  validOffer,
  validateImage,
  MAX_IMAGE_BYTES,
} from "../lib/commerce";
import { seed } from "../lib/seed";

describe("customer-facing commerce rules", () => {
  it("calculates free shipping after discounts and rounds whole-rupee discounts", () => {
    expect(orderTotals(1597, 10)).toEqual({
      subtotal: 1597,
      discount: 160,
      shipping: 0,
      total: 1437,
    });
    expect(orderTotals(1000, 10)).toEqual({
      subtotal: 1000,
      discount: 100,
      shipping: 99,
      total: 999,
    });
    expect(orderTotals(0).total).toBe(0);
  });
  it("does not sell draft, archived, unavailable, or out-of-stock products from a saved cart", () => {
    const product = seed.products[0];
    const cart = [{ productId: product.id, quantity: 99 }];
    expect(resolveCart(cart, [{ ...product, stock: 2 }])[0].quantity).toBe(2);
    expect(resolveCart(cart, [{ ...product, status: "draft" }])).toEqual([]);
    expect(resolveCart(cart, [{ ...product, status: "archived" }])).toEqual([]);
    expect(resolveCart(cart, [{ ...product, stock: 0 }])).toEqual([]);
    expect(resolveCart(cart, [])).toEqual([]);
  });
  it("rejects SVG, unsupported, empty, and oversized uploads", () => {
    expect(validateImage({ type: "image/svg+xml", size: 100 })).toBeTruthy();
    expect(validateImage({ type: "image/png", size: 0 })).toBeTruthy();
    expect(
      validateImage({ type: "image/jpeg", size: MAX_IMAGE_BYTES + 1 }),
    ).toBeTruthy();
    expect(
      validateImage({ type: "image/webp", size: MAX_IMAGE_BYTES }),
    ).toBeNull();
  });
  it("expires coupons and honors manual deactivation", () => {
    const offer = seed.offers[0];
    expect(validOffer(offer, "2030-12-31")).toBe(true);
    expect(validOffer(offer, "2031-01-01")).toBe(false);
    expect(validOffer({ ...offer, active: false }, "2026-12-03")).toBe(false);
  });
});
