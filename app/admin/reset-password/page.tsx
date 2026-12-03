import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordScreen } from "@/components/admin-auth";
export const metadata: Metadata = {
  title: "Reset studio password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function ResetPage() {
  return (
    <Suspense
      fallback={
        <main className="wrap page-main" role="status">
          Opening your reset link…
        </main>
      }
    >
      <ResetPasswordScreen />
    </Suspense>
  );
}
