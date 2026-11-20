export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(days: number): Date {
  return new Date(Date.now() + days * 86_400_000);
}

export function shortDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  return new Intl.DateTimeFormat("pt-AO", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function longDate(value: string): string {
  return new Intl.DateTimeFormat("pt-AO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value.slice(0, 10)}T12:00:00Z`));
}

export function weekday(value: string): string {
  return new Intl.DateTimeFormat("pt-AO", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${value.slice(0, 10)}T12:00:00Z`),
  );
}

export function dayNumber(value: string): string {
  return value.slice(8, 10);
}

export function monthLabel(value: string): string {
  return new Intl.DateTimeFormat("pt-AO", { month: "short", timeZone: "UTC" })
    .format(new Date(`${value.slice(0, 10)}T12:00:00Z`))
    .replace(".", "");
}
