const STATUS: Record<string, { label: string; style: string }> = {
  pending: { label: "Pendente", style: "bg-gold/20 text-ink" },
  confirmed: { label: "Confirmada", style: "bg-emerald-50 text-emerald-700" },
  in_progress: { label: "Em curso", style: "bg-sky-50 text-sky-700" },
  completed: { label: "Concluída", style: "bg-emerald-50 text-emerald-700" },
  cancelled: { label: "Cancelada", style: "bg-rose-50 text-rose-700" },
  expired: { label: "Expirada", style: "bg-ink/5 text-ink/60" },
  open: { label: "Aberta", style: "bg-gold/20 text-ink" },
  resolved: { label: "Resolvida", style: "bg-emerald-50 text-emerald-700" },
  closed: { label: "Encerrada", style: "bg-ink/5 text-ink/60" },
  approved: { label: "Aprovada", style: "bg-emerald-50 text-emerald-700" },
  rejected: { label: "Rejeitada", style: "bg-rose-50 text-rose-700" },
  active: { label: "Activa", style: "bg-emerald-50 text-emerald-700" },
  inactive: { label: "Inactiva", style: "bg-ink/5 text-ink/60" },
};

export function StatusBadge({ value }: { value: string }) {
  const status = STATUS[value.toLowerCase()];
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${status?.style ?? "bg-ink/5 text-ink/70"}`}
    >
      {status?.label ?? value.replaceAll("_", " ")}
    </span>
  );
}
