"use client";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { authClient } from "@/lib/auth-client";
import { AdminAccount, StudioLogin } from "./admin-auth";
import type { ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type {
  Booking,
  Category,
  CelebrityPost,
  Dashboard,
  Offer,
  Product,
  ProductInput,
  Settings,
} from "@/lib/types";
import { readImage, useStore } from "./store-provider";
import { seed } from "@/lib/seed";
import { ErrorMessage } from "./ui";

export type AdminService = {
  data: Dashboard;
  ready: boolean;
  user: ReactNode;
  saveProduct: (value: ProductInput, id?: string) => Promise<void>;
  archiveProduct: (id: string) => Promise<void>;
  saveCategory: (
    value: Omit<Category, "id"> & { imageStorageId?: string },
    id?: string,
  ) => Promise<void>;
  savePost: (
    value: Omit<CelebrityPost, "id"> & { imageStorageId?: string },
    id?: string,
  ) => Promise<void>;
  saveOffer: (value: Omit<Offer, "id">, id?: string) => Promise<void>;
  saveSettings: (settings: Settings) => Promise<void>;
  updateBooking: (id: string, status: Booking["status"]) => Promise<void>;
  upload: (
    file: File,
  ) => Promise<{ url: string; storageId?: string; alt: string }>;
  seed: () => Promise<void>;
};
export function DemoAdmin({
  children,
}: {
  children: (service: AdminService) => ReactNode;
}) {
  const { dashboard, updateDemo, ready, error } = useStore();
  const data = dashboard!;
  const saveProduct = async (value: ProductInput, id?: string) =>
    updateDemo((current) => {
      if (current.products.some((p) => p.slug === value.slug && p.id !== id))
        throw new Error("A product with this slug already exists.");
      const product: Product = { ...value, id: id ?? crypto.randomUUID() };
      return {
        ...current,
        products: id
          ? current.products.map((p) => (p.id === id ? product : p))
          : [product, ...current.products],
      };
    });
  if (error)
    return (
      <div className="wrap page-main">
        <ErrorMessage>{error}</ErrorMessage>
      </div>
    );
  return children({
    data,
    ready,
    user: (
      <span className="hidden text-sm text-muted sm:block">Local demo</span>
    ),
    saveProduct,
    archiveProduct: async (id) =>
      updateDemo((current) => ({
        ...current,
        products: current.products.map((p) =>
          p.id === id ? { ...p, status: "archived", featured: false } : p,
        ),
      })),
    saveCategory: async (value, id) =>
      updateDemo((current) => {
        if (
          current.categories.some(
            (c) =>
              c.name.toLowerCase() === value.name.toLowerCase() && c.id !== id,
          )
        )
          throw new Error("This category already exists.");
        const previous = current.categories.find((c) => c.id === id);
        const category = { ...value, id: id ?? crypto.randomUUID() };
        return {
          ...current,
          categories: id
            ? current.categories.map((c) => (c.id === id ? category : c))
            : [...current.categories, category],
          products:
            previous && previous.name !== value.name
              ? current.products.map((p) =>
                  p.category === previous.name
                    ? { ...p, category: value.name }
                    : p,
                )
              : current.products,
        };
      }),
    savePost: async (value, id) =>
      updateDemo((current) => ({
        ...current,
        posts: id
          ? current.posts.map((p) => (p.id === id ? { ...value, id } : p))
          : [...current.posts, { ...value, id: crypto.randomUUID() }],
      })),
    saveOffer: async (value, id) =>
      updateDemo((current) => {
        if (current.offers.some((o) => o.code === value.code && o.id !== id))
          throw new Error("This offer code already exists.");
        return {
          ...current,
          offers: id
            ? current.offers.map((o) => (o.id === id ? { ...value, id } : o))
            : [...current.offers, { ...value, id: crypto.randomUUID() }],
        };
      }),
    saveSettings: async (settings) =>
      updateDemo((current) => ({ ...current, settings })),
    updateBooking: async (id, status) =>
      updateDemo((current) => {
        const booking = current.bookings.find((b) => b.id === id);
        if (
          status !== "cancelled" &&
          booking &&
          current.bookings.some(
            (b) =>
              b.id !== id &&
              b.date === booking.date &&
              b.time === booking.time &&
              b.status !== "cancelled",
          )
        )
          throw new Error("This slot is already reserved.");
        return {
          ...current,
          bookings: current.bookings.map((b) =>
            b.id === id ? { ...b, status } : b,
          ),
        };
      }),
    upload: async (file) => {
      const processed = await readImage(file);
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read your image."));
        reader.readAsDataURL(processed);
      });
      return {
        url,
        alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
      };
    },
    seed: async () => updateDemo(() => structuredClone(seed)),
  });
}
export function ConnectedAdmin({
  children,
}: {
  children: (service: AdminService) => ReactNode;
}) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const session = authClient.useSession();
  const user = useQuery(api.auth.currentUser, isAuthenticated ? {} : "skip");
  const capabilities = useQuery(api.auth.capabilities);
  const data = useQuery(api.admin.dashboard, isAuthenticated ? {} : "skip");
  const saveProduct = useMutation(api.admin.saveProduct);
  const archiveProduct = useMutation(api.admin.archiveProduct);
  const saveCategory = useMutation(api.admin.saveCategory);
  const savePost = useMutation(api.admin.savePost);
  const saveOffer = useMutation(api.admin.saveOffer);
  const saveSettings = useMutation(api.admin.saveSettings);
  const updateBooking = useMutation(api.bookings.updateStatus);
  const uploadUrl = useMutation(api.admin.uploadUrl);
  const registerImage = useMutation(api.admin.registerImage);
  const seedCatalog = useMutation(api.admin.seedCatalog);
  if (session.isPending || isLoading)
    return (
      <div className="wrap page-main" role="status">
        Opening the studio…
      </div>
    );
  if (!session.data)
    return (
      <StudioLogin
        connected
        resetEnabled={capabilities?.passwordReset ?? false}
        serviceError={
          session.error
            ? "The sign-in service is unavailable. Please try again."
            : undefined
        }
      />
    );
  if (!isAuthenticated)
    return (
      <div className="wrap page-main">
        <ErrorMessage>
          Your session could not connect to the studio. Reload the page or sign
          out and try again.
        </ErrorMessage>
        <div className="mt-5">
          <AdminAccount name={session.data.user.name} />
        </div>
      </div>
    );
  if (user === undefined || data === undefined)
    return (
      <div className="wrap page-main" role="status">
        Loading your catalogue…
      </div>
    );
  if (!user)
    return (
      <StudioLogin
        connected
        resetEnabled={capabilities?.passwordReset ?? false}
        serviceError="Your session has expired. Please sign in again."
      />
    );
  if (data === null)
    return (
      <div className="wrap page-main">
        <h1 className="text-4xl">Studio access required</h1>
        <p className="my-5 text-muted">
          This account is not a store administrator. Ask the store owner to
          grant access.
        </p>
        <AdminAccount name={user.name} />
      </div>
    );
  return children({
    data,
    ready: true,
    user: <AdminAccount name={user.name} />,
    saveProduct: async (product, id) => {
      await saveProduct({
        id: id as Id<"products"> | undefined,
        product: {
          ...product,
          images: product.images.map((image) => ({
            ...image,
            storageId: image.storageId as Id<"_storage"> | undefined,
            mediaId: image.mediaId as Id<"media"> | undefined,
          })),
        },
      });
    },
    archiveProduct: async (id) => {
      await archiveProduct({ id: id as Id<"products"> });
    },
    saveCategory: async (value, id) => {
      await saveCategory({
        ...value,
        id: id as Id<"categories"> | undefined,
        imageStorageId: value.imageStorageId as Id<"_storage"> | undefined,
      });
    },
    savePost: async (value, id) => {
      await savePost({
        ...value,
        id: id as Id<"posts"> | undefined,
        imageStorageId: value.imageStorageId as Id<"_storage"> | undefined,
      });
    },
    saveOffer: async (value, id) => {
      await saveOffer({ ...value, id: id as Id<"offers"> | undefined });
    },
    saveSettings: async (settings) => {
      const {heroMediaUrl:_heroMediaUrl,heroMediaId,...rest}=settings;
      await saveSettings({...rest,heroMediaId:heroMediaId as Id<"media"> | undefined});
    },
    updateBooking: async (id, status) => {
      await updateBooking({ id: id as Id<"bookings">, status });
    },
    upload: async (file) => {
      const processed = await readImage(file);
      const url = await uploadUrl({});
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": processed.type },
        body: processed,
        signal: AbortSignal.timeout(60000),
      });
      if (!response.ok)
        throw new Error("Your image could not be uploaded. Try again.");
      const { storageId } = (await response.json()) as {
        storageId: Id<"_storage">;
      };
      const imageUrl = await registerImage({ storageId });
      if (!imageUrl) throw new Error("Could not retrieve your uploaded image.");
      return {
        url: imageUrl,
        storageId,
        alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
      };
    },
    seed: async () => {
      await seedCatalog({});
    },
  });
}
