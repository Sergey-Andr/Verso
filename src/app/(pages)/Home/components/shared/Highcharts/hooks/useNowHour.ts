import { useEffect, useState } from "react";
import dayjs from "@/utils/dayjs";

const POLL_MS = 30_000;

export const useNowHour = () => {
  const [nowHour, setNowHour] = useState(() => dayjs().hour());

  useEffect(() => {
    const id = setInterval(() => {
      const h = dayjs().hour();
      setNowHour((prev) => (prev === h ? prev : h));
    }, POLL_MS);
    return () => clearInterval(id);
  }, []);

  return nowHour;
};
