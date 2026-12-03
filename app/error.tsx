"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap flex min-h-[80vh] flex-col items-center justify-center text-center">
      <h1 className="text-5xl">A moment, please.</h1>
      <p className="mt-5 max-w-md text-lg text-muted">
        The store could not load. Check your connection and try again.
      </p>
      <button autoFocus className="btn mt-8" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
