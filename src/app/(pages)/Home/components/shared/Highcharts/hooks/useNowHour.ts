import { useEffect, useState } from "react";
import { getCityClock } from "@/utils/cityTime";

const POLL_MS = 30_000;

export const useNowHour = (utcOffsetSeconds?: number) => {
  const [nowHour, setNowHour] = useState(
    () => getCityClock(utcOffsetSeconds).hour,
  );

  useEffect(() => {
    const update = () => {
      const h = getCityClock(utcOffsetSeconds).hour;
      setNowHour((prev) => (prev === h ? prev : h));
    };
    update();
    const id = setInterval(update, POLL_MS);
    return () => clearInterval(id);
  }, [utcOffsetSeconds]);

  return nowHour;
};
