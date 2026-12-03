import { SiteShell } from "@/components/site-shell";
import { Reveal } from "@/components/motion";
export const metadata = { title: "Store information" };
export default function Policies() {
  return (
    <SiteShell>
      <main id="main" className="wrap page-main max-w-4xl">
        <p className="eyebrow mb-5">The thoughtful details</p>
        <h1 className="page-title-enter mb-12 text-6xl">Store information</h1>
        <p className="mb-10 rounded-2xl border border-gold/30 bg-gold/10 p-5 text-muted">
          The store is being prepared for launch. Final shipping, return,
          privacy, and purchase terms will be published here before orders open.
        </p>
        {[
          [
            "shipping",
            "Shipping",
            "The reference storefront offers delivery across India, with free shipping on orders above ₹999 after discounts. Delivery estimates and courier details will be confirmed at launch.",
          ],
          [
            "returns",
            "Returns & refunds",
            "The final returns and refund policy will be available before checkout opens. Please contact the studio before sending any item back.",
          ],
          [
            "privacy",
            "Privacy",
            "The local demo stores product images, catalogue changes, and trial requests in your browser. A connected store stores submitted trial details in its Convex backend; administrator access uses approved Better Auth accounts. Payment details are not collected by this preview.",
          ],
          [
            "terms",
            "Terms of service",
            "Checkout is currently a preview. No payment is processed and no purchase contract is created. Final purchase terms will be available before the store accepts orders.",
          ],
        ].map(([id, title, copy]) => (
          <Reveal
            as="section"
            id={id}
            key={id}
            className="border-t border-line py-10"
          >
            <h2 className="text-4xl">{title}</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted">{copy}</p>
          </Reveal>
        ))}
      </main>
    </SiteShell>
  );
}
