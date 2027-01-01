"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "2rem", background: "#f8fafc", color: "#1e293b", fontFamily: "Arial, Helvetica, sans-serif" }}>
          <section role="alert" style={{ maxWidth: "32rem", padding: "2rem", border: "1px solid #e2e8f0", borderRadius: "1rem", background: "#fff" }}>
            <p style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#be123c" }}>System error</p>
            <h1 style={{ marginTop: "0.75rem", fontSize: "1.6rem" }}>Makgotla could not start this page</h1>
            <p style={{ marginTop: "0.75rem", lineHeight: 1.6, color: "#64748b" }}>The page encountered an unexpected problem. Please retry. If it continues, contact your system administrator.</p>
            <button onClick={() => reset()} style={{ marginTop: "1.5rem", border: 0, borderRadius: "0.5rem", padding: "0.75rem 1rem", background: "#334155", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Try again</button>
          </section>
        </main>
      </body>
    </html>
  );
}
