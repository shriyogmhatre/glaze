import Link from "next/link";
export default function NotFound() {
  return (
    <main className="wrap flex min-h-screen flex-col items-center justify-center text-center">
      <p className="eyebrow mb-5">A little detour</p>
      <h1 className="text-6xl">This page has slipped away.</h1>
      <p className="mt-6 text-xl text-muted">
        There’s still something lovely waiting in the collection.
      </p>
      <Link className="btn mt-8" href="/shop">
        Back to the shop
      </Link>
    </main>
  );
}
