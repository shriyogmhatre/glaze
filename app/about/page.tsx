import Image from "next/image";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import { Reveal } from "@/components/motion";
export const metadata = { title: "Our story" };
export default function About() {
  return (
    <SiteShell>
      <main id="main" className="wrap page-main">
        <Reveal className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="eyebrow mb-5">The Glazee story</p>
            <h1 className="text-6xl font-light leading-[.95] sm:text-8xl">
              Small details.
              <br />
              Lovely rituals.
            </h1>
            <p className="mt-8 max-w-lg text-xl leading-relaxed text-muted">
              We believe beauty belongs in your everyday moments. A little art
              at your fingertips. A quiet confidence that feels entirely your
              own.
            </p>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              Our handcrafted press-on sets bring a considered finish to your
              at-home ritual. Made to apply with ease, wear with joy, and love
              all over again.
            </p>
            <Link href="/shop" className="btn mt-9">
              Find your set
            </Link>
          </div>
          <div className="relative aspect-[.9] overflow-hidden rounded-[40px]">
            <Image
              src="/images/new-arrival.jpg"
              alt="The detail of a handcrafted manicure"
              fill
              sizes="(max-width:1023px) 100vw,50vw"
              priority
              className="object-cover"
            />
          </div>
        </Reveal>
        <div className="mt-24 grid gap-8 border-y border-line py-14 sm:grid-cols-3">
          {[
            [
              "Art, in the details",
              "Considered shapes, thoughtful finishes, and a set for every mood.",
            ],
            [
              "Your time, beautifully",
              "An elevated manicure without rearranging your day.",
            ],
            [
              "Made to be re-loved",
              "Remove gently, store carefully, and bring your favourites back.",
            ],
          ].map(([title, copy], index) => (
            <Reveal as="article" delay={index * 80} key={title}>
              <h2 className="text-3xl">{title}</h2>
              <p className="mt-4 text-lg text-muted">{copy}</p>
            </Reveal>
          ))}
        </div>
      </main>
    </SiteShell>
  );
}
