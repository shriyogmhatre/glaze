import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
export const metadata = { title: "Your application ritual" };
export default function Tutorial() {
  return (
    <SiteShell>
      <main id="main" className="wrap page-main max-w-5xl">
        <p className="eyebrow mb-5">A few minutes, all yours</p>
        <h1 className="text-6xl font-light sm:text-8xl">Your new ritual.</h1>
        <p className="mt-7 max-w-2xl text-xl text-muted">
          A lovely finish starts with a little preparation. Here’s how to find
          your fit and make it last.
        </p>
        <div className="my-14 grid gap-6 md:grid-cols-3">
          {[
            [
              "Prep",
              "Wash and dry your hands. Gently push back cuticles, lightly buff the nail surface, and clean with the included alcohol wipe.",
            ],
            [
              "Find your fit",
              "Match each press-on to your natural nail. Choose a size that sits comfortably from edge to edge, without covering your skin.",
            ],
            [
              "Press & go",
              "Apply the adhesive tabs or nail glue according to the included guide. Press firmly for 30 seconds and avoid water immediately after application.",
            ],
          ].map(([title, copy]) => (
            <article className="panel" key={title}>
              <h2 className="text-4xl">{title}</h2>
              <p className="mt-5 text-lg leading-relaxed text-muted">{copy}</p>
            </article>
          ))}
        </div>
        <section id="sizing" className="border-t border-line py-12">
          <h2 className="text-4xl">A fit that feels like you.</h2>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted">
            Every set includes a range of sizes. Lay the nail against your
            natural nail before applying adhesive. If you’re between sizes,
            choose the larger nail and gently file the edges. For a personal
            fitting, book a complimentary trial.
          </p>
          <Link className="btn mt-7" href="/booking">
            Book a trial
          </Link>
        </section>
        <section className="border-t border-line pt-12">
          <h2 className="text-4xl">Remove gently. Re-love often.</h2>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted">
            Soak in warm, soapy water with a little oil and gently loosen the
            edges. Never pull or force a nail off. Clean any remaining adhesive
            from the press-on and store it in its tray for next time.
          </p>
        </section>
      </main>
    </SiteShell>
  );
}
