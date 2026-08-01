"use client";

/**
 * Last-resort boundary: catches errors thrown in the root layout itself, where
 * the normal error.tsx cannot help. It must render its own <html>/<body>, and
 * cannot use the language provider (that lives inside the layout that failed),
 * so the copy here is bilingual and dependency-free.
 */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          background: "#0f1620",
          color: "#f2f0e9",
          padding: "2rem",
        }}
      >
        <main style={{ maxWidth: "28rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.5rem", marginBottom: ".5rem" }}>
            Ada yang bermasalah · Something went wrong
          </h1>
          <p style={{ opacity: 0.75, lineHeight: 1.6, marginBottom: "1.5rem" }}>
            Aplikasi gagal dimuat. Coba lagi, atau kembali ke beranda.
            <br />
            The app failed to load. Try again, or head back home.
          </p>
          <div style={{ display: "flex", gap: ".5rem", justifyContent: "center" }}>
            <button
              onClick={reset}
              style={{
                padding: ".5rem 1rem",
                borderRadius: ".5rem",
                border: "none",
                background: "#8fd0d8",
                color: "#0f1620",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Coba lagi / Try again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages --
                this boundary replaces the root layout, so next/link is not
                available; a full page load is exactly what we want here. */}
            <a
              href="/"
              style={{
                padding: ".5rem 1rem",
                borderRadius: ".5rem",
                border: "1px solid rgba(255,255,255,.2)",
                color: "inherit",
                textDecoration: "none",
              }}
            >
              Beranda / Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
