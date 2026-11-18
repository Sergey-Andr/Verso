import { fetchForecast } from "@/services/forecast";
import { getDayNote } from "@/services/dayNote/note";
import { DayNoteLang } from "@/services/dayNote/prompt";

export const runtime = "nodejs";

const LANGS: readonly DayNoteLang[] = ["ru", "uk", "en"];

const coordinate = (value: string | null, limit: number): number | null => {
  if (value === null || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && Math.abs(parsed) <= limit ? parsed : null;
};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = coordinate(params.get("lat"), 90);
  const lon = coordinate(params.get("lon"), 180);
  const lang = params.get("lang") as DayNoteLang;

  if (lat === null || lon === null || !LANGS.includes(lang)) {
    return Response.json({ note: null }, { status: 400 });
  }

  let forecast;
  try {
    forecast = await fetchForecast({ lat, lon });
  } catch {
    return Response.json({ note: null }, { status: 503 });
  }

  const note = await getDayNote({ lat, lon, lang, forecast });
  return Response.json(
    { note },
    {
      headers: { "cache-control": note ? "private, max-age=600" : "no-store" },
    },
  );
}
