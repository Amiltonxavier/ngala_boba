const dateFormatter = new Intl.DateTimeFormat("pt-AO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Luanda",
});

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

export function formatKz(value: number | string | null | undefined): string {
  const amount = Number(value ?? 0);
  if (Number.isNaN(amount)) return "—";
  return `${amount.toLocaleString("pt-AO", { maximumFractionDigits: 0 })} Kz`;
}
