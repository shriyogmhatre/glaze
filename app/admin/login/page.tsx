import type { Metadata } from "next";
import { AdminLoginScreen } from "@/components/admin-auth";
export const metadata: Metadata = {
  title: "Studio sign in",
  robots: { index: false, follow: false },
};
export default function LoginPage() {
  return <AdminLoginScreen />;
}
