"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexReactClient, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { seed } from "@/lib/seed";
import { readDemo, writeDemo } from "@/lib/demo-store";
import type {
  Booking,
  CartItem,
  Catalog,
  Dashboard,
  Product,
} from "@/lib/types";
import { validateImage } from "@/lib/commerce";

type StoreContextValue = {
  mode: "demo" | "live";
  catalog: Catalog;
  ready: boolean;
  error: string;
  dashboard?: Dashboard;
  updateDemo: (change: (current: Dashboard) => Dashboard) => Promise<void>;
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  setQuantity: (id: string, quantity: number) => void;
  removeFromCart: (id: string) => void;
  wishlist: string[];
  toggleWishlist: (id: string) => void;
  notify: (message: string) => void;
  book: (value: Omit<Booking, "id" | "status">) => Promise<string>;
  subscribe: (email: string) => Promise<void>;
};
const StoreContext = createContext<StoreContextValue | null>(null);
export const useStore = () => {
  const store = useContext(StoreContext);
  if (!store) throw new Error("StoreProvider is missing.");
  return store;
};
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

export function Providers({ children }: { children: ReactNode }) {
  if (convex && clerkKey)
    return (
      <ClerkProvider publishableKey={clerkKey}>
        <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
          <LiveStore>{children}</LiveStore>
        </ConvexProviderWithClerk>
      </ClerkProvider>
    );
  if (convexUrl || clerkKey)
    return (
      <div className="mx-auto max-w-xl px-6 py-32">
        <h1 className="text-4xl">Finish connecting your store</h1>
        <p className="mt-5">
          Set both NEXT_PUBLIC_CONVEX_URL and NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
          or leave both blank to use the local demo.
        </p>
      </div>
    );
  return <DemoStore>{children}</DemoStore>;
}

function SharedStore({
  children,
  value,
}: {
  children: ReactNode;
  value: Omit<
    StoreContextValue,
    | "cart"
    | "addToCart"
    | "setQuantity"
    | "removeFromCart"
    | "wishlist"
    | "toggleWishlist"
    | "notify"
  >;
}) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState("");
  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem("glazee-bag-v1") ?? "[]",
      );
      if (Array.isArray(stored))
        setCart(
          stored.filter(
            (i) =>
              i &&
              typeof i.productId === "string" &&
              Number.isInteger(i.quantity) &&
              i.quantity > 0,
          ),
        );
      const saved: unknown = JSON.parse(
        localStorage.getItem("glazee-wishlist-v1") ?? "[]",
      );
      if (Array.isArray(saved))
        setWishlist(saved.filter((i) => typeof i === "string"));
    } catch {
      setToast(
        "Your saved bag could not be loaded. You can start a new selection.",
      );
    }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("glazee-bag-v1", JSON.stringify(cart));
      localStorage.setItem("glazee-wishlist-v1", JSON.stringify(wishlist));
    } catch {
      setToast("Your browser could not save your bag for later.");
    }
  }, [cart, wishlist, hydrated]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 4500);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  function addToCart(product: Product, quantity = 1) {
    if (product.stock < 1 || product.status !== "active") return;
    setCart((items) => {
      const previous = items.find((i) => i.productId === product.id);
      const nextQuantity = Math.min(
        product.stock,
        (previous?.quantity ?? 0) + quantity,
      );
      return previous
        ? items.map((i) =>
            i.productId === product.id ? { ...i, quantity: nextQuantity } : i,
          )
        : [...items, { productId: product.id, quantity: nextQuantity }];
    });
    setToast(`${product.name} added to your bag.`);
  }
  return (
    <StoreContext.Provider
      value={{
        ...value,
        cart,
        wishlist,
        addToCart,
        notify: setToast,
        setQuantity: (id, quantity) => {
          const product = value.catalog.products.find((p) => p.id === id);
          if (product)
            setCart((items) =>
              items.map((i) =>
                i.productId === id
                  ? {
                      ...i,
                      quantity: Math.max(1, Math.min(product.stock, quantity)),
                    }
                  : i,
              ),
            );
        },
        removeFromCart: (id) =>
          setCart((items) => items.filter((i) => i.productId !== id)),
        toggleWishlist: (id) =>
          setWishlist((items) =>
            items.includes(id) ? items.filter((i) => i !== id) : [...items, id],
          ),
      }}
    >
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className={`toast ${toast ? "toast-visible" : ""}`}
      >
        {toast}
      </div>
    </StoreContext.Provider>
  );
}

function DemoStore({ children }: { children: ReactNode }) {
  const [data, setData] = useState(seed);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const dataRef = useRef(data);
  const queue = useRef(Promise.resolve());
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const saved = await readDemo();
        if (active) {
          dataRef.current = saved ?? seed;
          setData(dataRef.current);
          setReady(true);
          setError("");
        }
      } catch (e) {
        if (active)
          setError(
            e instanceof Error ? e.message : "Could not load your catalogue.",
          );
      }
    };
    void load();
    channel.current =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("glazee-demo")
        : null;
    if (channel.current) channel.current.onmessage = () => void load();
    return () => {
      active = false;
      channel.current?.close();
    };
  }, []);
  async function updateDemo(change: (current: Dashboard) => Dashboard) {
    if (!ready) throw new Error("Wait for the catalogue to finish loading.");
    const next = queue.current.then(async () => {
      const current = (await readDemo()) ?? dataRef.current;
      const updated = change(current);
      await writeDemo(updated);
      dataRef.current = updated;
      setData(updated);
      channel.current?.postMessage("updated");
    });
    queue.current = next.catch(() => undefined);
    return next;
  }
  return (
    <SharedStore
      value={{
        mode: "demo",
        ready,
        error,
        dashboard: data,
        catalog: {
          ...data,
          products: data.products.filter((p) => p.status === "active"),
        },
        updateDemo,
        book: async (value) => {
          const id = crypto.randomUUID();
          await updateDemo((current) => {
            if (
              current.bookings.some(
                (b) =>
                  b.date === value.date &&
                  b.time === value.time &&
                  b.status !== "cancelled",
              )
            )
              throw new Error(
                "This time was just booked. Please choose another time.",
              );
            return {
              ...current,
              bookings: [
                ...current.bookings,
                { ...value, id, status: "pending" },
              ],
            };
          });
          return id;
        },
        subscribe: async (email) => {
          sessionStorage.setItem("glazee-demo-newsletter", email);
        },
      }}
    >
      {children}
    </SharedStore>
  );
}

function LiveStore({ children }: { children: ReactNode }) {
  const catalog = useQuery(api.catalog.list);
  const createBooking = useMutation(api.bookings.create);
  const subscribe = useMutation(api.catalog.subscribe);
  return (
    <SharedStore
      value={{
        mode: "live",
        catalog: catalog ?? {
          products: [],
          categories: [],
          posts: [],
          settings: seed.settings,
        },
        ready: catalog !== undefined,
        error: "",
        updateDemo: async () => {
          throw new Error(
            "Local demo storage is disabled for a connected store.",
          );
        },
        book: async (value) => createBooking(value),
        subscribe: async (email) => {
          await subscribe({ email });
        },
      }}
    >
      {children}
    </SharedStore>
  );
}

export async function readImage(file: File) {
  const error = validateImage(file);
  if (error) throw new Error(error);
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error("Image processing is unavailable in this browser.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (result) =>
          result
            ? resolve(result)
            : reject(new Error("Could not process this image.")),
        "image/webp",
        0.88,
      ),
    );
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", {
      type: "image/webp",
    });
  } finally {
    bitmap.close();
  }
}
