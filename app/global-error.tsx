"use client";
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          padding: "15vh 24px",
          background: "#f3f1ea",
          color: "#3d4139",
          fontFamily: "Georgia,serif",
          textAlign: "center",
        }}
      >
        <h1>The studio could not connect.</h1>
        <p>
          Please check your connection and the store configuration, then try
          again.
        </p>
        <button
          autoFocus
          onClick={reset}
          style={{
            marginTop: 20,
            padding: "14px 24px",
            borderRadius: 30,
            border: "1px solid #828e75",
            background: "#828e75",
            color: "white",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
