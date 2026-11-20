export const LUANDA_TIME_ZONE = "Africa/Luanda";
export const LUANDA_OFFSET_HOURS = 1;

const MONTHS_PT = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** Luanda has no daylight saving time, so a fixed UTC+1 offset is safe. */
export function combineLuandaDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+01:00`);
}

export function formatLuandaDate(date: string | Date): string {
  const value = typeof date === "string" ? new Date(`${date}T12:00:00Z`) : date;
  const day = value.getUTCDate();
  const month = MONTHS_PT[value.getUTCMonth()] ?? "";
  return `${day} de ${month} de ${value.getUTCFullYear()}`;
}

export function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}
