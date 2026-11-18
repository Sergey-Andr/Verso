import { useEffect, useState } from "react";

const LANGS = new Set(["ru", "uk", "en"]);

export const useDayNote = (
  lat: number | undefined,
  lon: number | undefined,
  language: string,
  enabled: boolean,
): string | null => {
  const [note, setNote] = useState<string | null>(null);
  const lang = language.slice(0, 2);
  const ready =
    enabled &&
    typeof lat === "number" &&
    typeof lon === "number" &&
    LANGS.has(lang);

  useEffect(() => {
    setNote(null);
    if (!ready) return;
    const controller = new AbortController();
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lon),
      lang,
    });
    fetch(`/api/day-note?${params}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { note?: string | null } | null) => {
        if (typeof body?.note === "string" && body.note) setNote(body.note);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [ready, lat, lon, lang]);

  return note;
};
