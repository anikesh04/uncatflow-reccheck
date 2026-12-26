export interface CountdownParts {
  isOverdue: boolean;
  days: number;
  hours: number;
  minutes: number;
  isUrgent: boolean;
}

export function computeCountdownParts(
  deadlineIso: string,
  nowMs: number,
): CountdownParts {
  const targetMs = Date.parse(deadlineIso);
  if (Number.isNaN(targetMs)) {
    return { isOverdue: false, days: 0, hours: 0, minutes: 0, isUrgent: false };
  }

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    const overdueMs = Math.abs(diffMs);
    const totalMinutes = Math.floor(overdueMs / 60_000);
    return {
      isOverdue: true,
      days: Math.floor(totalMinutes / 1440),
      hours: Math.floor((totalMinutes % 1440) / 60),
      minutes: totalMinutes % 60,
      isUrgent: true,
    };
  }

  const totalMinutes = Math.ceil(diffMs / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const isUrgent = diffMs <= 48 * 60 * 60 * 1000;

  return { isOverdue: false, days, hours, minutes, isUrgent };
}

export function formatDeadlineDisplay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatTxDate(dateStr: string): string {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const date = new Date(
    Number.parseInt(match[1], 10),
    Number.parseInt(match[2], 10) - 1,
    Number.parseInt(match[3], 10),
  );
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
