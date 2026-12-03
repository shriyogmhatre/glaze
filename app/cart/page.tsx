"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "convex/react";
import {
  Check,
  CreditCard,
  Gem,
  LockKeyhole,
  Minus,
  Plus,
  Smartphone,
  Truck,
  X,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { SiteShell } from "@/components/site-shell";
import { ProductArt } from "@/components/product-card";
import { useStore } from "@/components/store-provider";
import { EmptyState, ErrorMessage } from "@/components/ui";
import {
  indiaToday,
  money,
  orderTotals,
  resolveCart,
  validOffer,
} from "@/lib/commerce";

type AppliedOffer = { code: string; percent: number } | null;
function LiveOffer({
  code,
  onResult,
}: {
  code: string;
  onResult: (offer: AppliedOffer | undefined) => void;
}) {
  const offer = useQuery(
    api.catalog.offer,
    code ? { code, today: indiaToday() } : "skip",
  );
  useEffect(() => {
    onResult(offer);
  }, [offer, onResult]);
  return null;
}
export default function CartPage() {
  const { cart, catalog, setQuantity, removeFromCart, mode, dashboard, ready } =
    useStore();
  const items = resolveCart(cart, catalog.products);
  const [step, setStep] = useState<
    "cart" | "address" | "payment" | "confirmation"
  >("cart");
  const [coupon, setCoupon] = useState("");
  const [requestedCode, setRequestedCode] = useState("");
  const [applied, setApplied] = useState<AppliedOffer>(null);
  const [couponError, setCouponError] = useState("");
  const [address, setAddress] = useState<Record<string, string>>({});
  const [payment, setPayment] = useState("upi");
  const focusRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (step === "address") focusRef.current?.focus();
  }, [step]);
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const totals = orderTotals(subtotal, applied?.percent);
  function applyCoupon() {
    const code = coupon.trim().toUpperCase();
    setCouponError("");
    if (!code) {
      setCouponError("Enter an offer code.");
      return;
    }
    if (mode === "demo") {
      const offer = dashboard?.offers.find(
        (o) => o.code === code && validOffer(o, indiaToday()),
      );
      if (offer) setApplied({ code: offer.code, percent: offer.percent });
      else {
        setApplied(null);
        setCouponError("This code is invalid or has expired.");
      }
    } else {
      setApplied(null);
      setRequestedCode(code);
    }
  }
  function offerResult(offer: AppliedOffer | undefined) {
    if (offer !== undefined) {
      setApplied(offer);
      setCouponError(offer ? "" : "This code is invalid or has expired.");
    }
  }
  return (
    <SiteShell>
      <main id="main" className="wrap page-main cart-page">
        <p className="eyebrow mb-4 tracking-[.28em]">A considered edit</p>
        <h1 className="page-title-enter mb-12 text-6xl font-medium leading-[.85] tracking-[-.04em] sm:text-8xl">
          {step === "cart"
            ? "Your Cart"
            : step === "confirmation"
              ? "Made for your moment."
              : "Checkout"}
        </h1>
        {step === "confirmation" ? (
          <div className="panel mx-auto max-w-2xl py-14 text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-sage/15 text-sage">
              <Check size={38} />
            </div>
            <p className="eyebrow mb-4">Demo confirmation</p>
            <h2 className="text-4xl">Your selection looks lovely.</h2>
            <p className="mt-5 leading-relaxed text-muted">
              This is a checkout preview. No payment was taken and no order was
              placed. Your bag is saved for when the store is ready.
            </p>
            <Link className="btn mt-8" href="/shop">
              Continue shopping
            </Link>
          </div>
        ) : !items.length ? (
          <EmptyState title="Your cart is waiting for something beautiful.">
            <p>
              {ready
                ? "Find a set that feels like you."
                : "Loading your selection…"}
            </p>
            <Link className="btn mt-7" href="/shop">
              Explore the collection
            </Link>
          </EmptyState>
        ) : (
          <div className="grid items-start gap-12 lg:grid-cols-[1.35fr_.85fr] lg:gap-20">
            <section key={step} className="step-stage">
              {step === "cart" ? (
                <>
                  <div className="mb-0 flex items-end justify-between border-b border-line pb-4">
                    <h2 className="text-3xl">Your selection</h2>
                    <span className="text-xs text-muted">
                      {items.reduce((sum, item) => sum + item.quantity, 0)}{" "}
                      pieces
                    </span>
                  </div>
                  {items.map(({ product, quantity }) => (
                    <article
                      key={product.id}
                      className="flex gap-4 border-b border-line/70 py-6 sm:gap-6"
                    >
                      <ProductArt
                        product={product}
                        className="h-28 w-28 shrink-0 rounded-[24px] [&>div:nth-child(2)]:h-16 [&>div:nth-child(2)]:w-10"
                      />
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex justify-between gap-2">
                          <div>
                            <h3 className="text-2xl leading-none">
                              {product.name}
                            </h3>
                            <p className="mt-2 text-xs text-muted">
                              {product.category}
                            </p>
                          </div>
                          <button
                            className="icon-btn -mr-2 -mt-2 text-muted"
                            aria-label={`Remove ${product.name}`}
                            onClick={() => removeFromCart(product.id)}
                          >
                            <X size={16} />
                          </button>
                        </div>
                        <div className="mt-3 flex items-end justify-between gap-3">
                          <div className="flex items-center gap-1 rounded-full border border-line px-1">
                            <button
                              className="icon-btn min-h-8 min-w-8"
                              aria-label={`Decrease ${product.name} quantity`}
                              disabled={quantity <= 1}
                              onClick={() =>
                                setQuantity(product.id, quantity - 1)
                              }
                            >
                              <Minus size={13} />
                            </button>
                            <span className="min-w-4 text-center text-xs">
                              {quantity}
                            </span>
                            <button
                              className="icon-btn min-h-8 min-w-8"
                              aria-label={`Increase ${product.name} quantity`}
                              disabled={quantity >= product.stock}
                              onClick={() =>
                                setQuantity(product.id, quantity + 1)
                              }
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                          <strong className="whitespace-nowrap text-sm">
                            {money(product.price * quantity)}
                          </strong>
                        </div>
                      </div>
                    </article>
                  ))}
                  <Link
                    href="/shop"
                    className="mt-7 inline-block text-sm font-semibold text-sage hover:underline"
                  >
                    Continue Shopping
                  </Link>
                  <form
                    className="mt-12"
                    onSubmit={(e) => {
                      e.preventDefault();
                      applyCoupon();
                    }}
                  >
                    <label
                      className="mb-3 block text-xs font-semibold uppercase tracking-[.16em] text-muted"
                      htmlFor="coupon"
                    >
                      Have a coupon?
                    </label>
                    <div className="flex max-w-md gap-2">
                      <input
                        autoFocus
                        id="coupon"
                        className="field min-w-0 flex-1 rounded-full bg-transparent"
                        value={coupon}
                        onChange={(e) => setCoupon(e.target.value)}
                        placeholder="Enter code"
                        maxLength={30}
                      />
                      <button className="btn btn-outline text-xs" type="submit">
                        Apply
                      </button>
                    </div>
                    {applied && (
                      <p className="mt-3 flex items-center gap-2 text-sm text-sage">
                        {applied.code} applied — you saved{" "}
                        {money(totals.discount)}
                        <button
                          type="button"
                          className="icon-btn min-h-7 min-w-7"
                          aria-label="Remove coupon"
                          onClick={() => {
                            setApplied(null);
                            setRequestedCode("");
                          }}
                        >
                          <X size={13} />
                        </button>
                      </p>
                    )}
                    {couponError && (
                      <div className="mt-3">
                        <ErrorMessage>{couponError}</ErrorMessage>
                      </div>
                    )}
                  </form>
                </>
              ) : step === "address" ? (
                <form
                  id="shipping-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    setAddress(
                      Object.fromEntries(
                        Array.from(form.entries()).map(([key, value]) => [
                          key,
                          String(value),
                        ]),
                      ),
                    );
                    setStep("payment");
                  }}
                  className="panel space-y-6"
                >
                  <button
                    type="button"
                    className="text-sm text-sage hover:underline"
                    onClick={() => setStep("cart")}
                  >
                    Back to cart
                  </button>
                  <h2 className="text-3xl">Shipping details</h2>
                  <div className="grid gap-5 sm:grid-cols-2">
                    {[
                      {
                        name: "name",
                        label: "Full Name",
                        wide: true,
                        autoComplete: "name",
                      },
                      {
                        name: "phone",
                        label: "Phone",
                        type: "tel",
                        autoComplete: "tel",
                      },
                      {
                        name: "email",
                        label: "Email",
                        type: "email",
                        autoComplete: "email",
                      },
                      {
                        name: "line1",
                        label: "Address Line 1",
                        wide: true,
                        autoComplete: "address-line1",
                      },
                      {
                        name: "line2",
                        label: "Address Line 2 (optional)",
                        wide: true,
                        autoComplete: "address-line2",
                      },
                      {
                        name: "city",
                        label: "City",
                        autoComplete: "address-level2",
                      },
                      {
                        name: "state",
                        label: "State",
                        autoComplete: "address-level1",
                      },
                      {
                        name: "pincode",
                        label: "Pincode",
                        autoComplete: "postal-code",
                      },
                    ].map((field, index) => (
                      <label
                        key={field.name}
                        className={`form-label ${field.wide ? "sm:col-span-2" : ""}`}
                      >
                        {field.label}
                        <input
                          ref={index === 0 ? focusRef : undefined}
                          className="field"
                          name={field.name}
                          type={field.type ?? "text"}
                          autoComplete={field.autoComplete}
                          maxLength={field.name === "pincode" ? 6 : 254}
                          pattern={
                            field.name === "pincode"
                              ? "[1-9][0-9]{5}"
                              : field.name === "phone"
                                ? "[+0-9 -]{10,16}"
                                : undefined
                          }
                          required={field.name !== "line2"}
                          defaultValue={address[field.name] ?? ""}
                        />
                      </label>
                    ))}
                  </div>
                  <p className="text-sm text-muted">
                    {mode === "demo"
                      ? "Preview only. These details stay on this page and are not submitted."
                      : "Payments are not yet connected. Shipping details remain on this page."}
                  </p>
                  <button className="btn w-full" type="submit">
                    Continue to payment
                  </button>
                </form>
              ) : (
                <div className="panel space-y-6">
                  <button
                    className="text-sm text-sage hover:underline"
                    onClick={() => setStep("address")}
                  >
                    Edit shipping details
                  </button>
                  <h2 className="text-3xl">Choose a payment method</h2>
                  <p className="text-sm text-muted">
                    Deliver to {address.name} · {address.city},{" "}
                    {address.pincode}
                  </p>
                  <div className="space-y-3">
                    {[
                      { key: "upi", label: "UPI", icon: Smartphone },
                      {
                        key: "card",
                        label: "Credit / Debit Card",
                        icon: CreditCard,
                      },
                    ].map(({ key, label, icon: Icon }) => (
                      <label
                        key={key}
                        className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-5 ${payment === key ? "border-sage bg-sage/5" : "border-line"}`}
                      >
                        <input
                          autoFocus={key === "upi"}
                          type="radio"
                          name="payment"
                          value={key}
                          checked={payment === key}
                          onChange={() => setPayment(key)}
                          className="accent-[#828e75]"
                        />
                        <Icon size={22} className="text-sage" />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="rounded-2xl border border-gold/40 bg-gold/10 p-5 text-sm leading-relaxed">
                    Payment processing needs a connected payment gateway.{" "}
                    {mode === "demo"
                      ? "You can preview the confirmation below; no order or charge will be created."
                      : "Checkout will open once the store owner connects payments."}
                  </div>
                  <button
                    className="btn w-full"
                    disabled={mode === "live"}
                    onClick={() => setStep("confirmation")}
                  >
                    {mode === "demo"
                      ? "Preview confirmation"
                      : "Payments not connected"}
                  </button>
                </div>
              )}
            </section>
            <aside className="rounded-[28px] bg-surface p-7 shadow-[0_14px_40px_rgba(78,82,64,.09)] sm:p-9 lg:sticky lg:top-36">
              <h2 className="text-3xl">Order summary</h2>
              <div className="mt-8 space-y-4 border-b border-line/60 pb-7 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span>{money(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted">
                    Discount{" "}
                    {applied && `(${applied.code} -${applied.percent}%)`}
                  </span>
                  <span className="text-sage">− {money(totals.discount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Shipping</span>
                  <span>
                    {totals.shipping ? money(totals.shipping) : "Free"}
                  </span>
                </div>
              </div>
              <div className="flex justify-between py-6 text-lg font-bold">
                <span>Grand Total</span>
                <span>{money(totals.total)}</span>
              </div>
              {step === "cart" && (
                <button
                  className="btn w-full normal-case tracking-normal"
                  disabled={!items.length}
                  onClick={() => setStep("address")}
                >
                  Proceed to Checkout
                </button>
              )}
              <div className="mt-8 grid gap-4 border-t border-line/60 pt-7">
                {[
                  { label: "Secure Payment", icon: LockKeyhole },
                  { label: "Free Shipping above ₹999", icon: Truck },
                  { label: "Premium Quality", icon: Gem },
                ].map(({ label, icon: Icon }) => (
                  <div
                    key={label}
                    className="flex items-center gap-3 text-xs text-muted"
                  >
                    <Icon size={17} strokeWidth={1.5} className="text-gold" />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}
        {mode === "live" && requestedCode && (
          <LiveOffer code={requestedCode} onResult={offerResult} />
        )}
      </main>
    </SiteShell>
  );
}
