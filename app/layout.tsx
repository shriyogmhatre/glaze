import type { Metadata } from "next";
import { Providers } from "@/components/store-provider";
import { MotionProvider } from "@/components/motion";
import "./fonts.css";
import "./globals.css";
import "./studio.css";

export const metadata: Metadata = {
  title: { default: "Glazee — Wear art. Own it.", template: "%s | Glazee" },
  description:
    "Handcrafted press-on nails for every mood. Discover considered sets, custom designs, and your new at-home ritual.",
  icons: { icon: "/icon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <MotionProvider>
          <Providers>{children}</Providers>
        </MotionProvider>
      </body>
    </html>
  );
}
