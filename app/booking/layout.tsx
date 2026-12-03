import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Book a trial",
  description:
    "Find your perfect fit with a complimentary Glazee press-on nail trial.",
};
export default function BookingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
