"use client";

import React, { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("global error boundary:", error);
  }, [error]);

  return (
    <html lang="uk">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.75rem",
          padding: "1.5rem",
          textAlign: "center",
          background: "#0c0920",
          color: "#fff",
          fontFamily: "system-ui, Arial, sans-serif",
        }}
      >
        <h1 style={{ fontSize: "1.5rem", fontWeight: 600 }}>
          Verso тимчасово недоступний
        </h1>
        <p style={{ maxWidth: "28rem", opacity: 0.7 }}>
          Сталася помилка на нашому боці. Спробуйте оновити сторінку за хвилину.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            marginTop: "0.5rem",
            borderRadius: "9999px",
            border: "none",
            background: "rgba(255,255,255,0.15)",
            color: "#fff",
            padding: "0.5rem 1.5rem",
            cursor: "pointer",
          }}
        >
          Спробувати ще раз
        </button>
      </body>
    </html>
  );
}
