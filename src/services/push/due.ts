export type Schedule = {
  hour: number;
  timeZone: string;
  lastSentAt: Date | null;
};

export const isValidTimeZone = (timeZone: string): boolean => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
};

const formatters = new Map<string, Intl.DateTimeFormat>();

const formatterFor = (timeZone: string): Intl.DateTimeFormat => {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
};

export const localSlot = (
  at: Date,
  timeZone: string,
): { key: string; hour: number } => {
  const parts = Object.fromEntries(
    formatterFor(timeZone)
      .formatToParts(at)
      .map((part) => [part.type, part.value]),
  );
  const hour = Number(parts.hour) % 24;
  return {
    key: `${parts.year}-${parts.month}-${parts.day} ${String(hour).padStart(2, "0")}`,
    hour,
  };
};

export const isDue = (schedule: Schedule, now: Date): boolean => {
  if (!isValidTimeZone(schedule.timeZone)) return false;
  const slot = localSlot(now, schedule.timeZone);
  if (slot.hour !== schedule.hour) return false;
  if (!schedule.lastSentAt) return true;
  return localSlot(schedule.lastSentAt, schedule.timeZone).key !== slot.key;
};
