import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Our collection",
  description:
    "Discover handcrafted Glazee press-on nails. Shop by season, mood, new arrivals, and best sellers.",
};
export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
