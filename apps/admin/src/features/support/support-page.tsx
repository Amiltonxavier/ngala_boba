import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent } from "react";
import { adminApi, type AdminTicket, type TicketStatus } from "../../shared/api/admin-api";
import { errorMessage } from "../../shared/api/api-client";
import { CELL_CLASS, DataTable } from "../../shared/components/data-table";
import {
  EmptyState,
  ErrorState,
  InlineNotice,
  LoadingState,
} from "../../shared/components/data-state";
import { PageHeader } from "../../shared/components/page-header";
import { StatusBadge } from "../../shared/components/status-badge";
import { formatDate } from "../../shared/utils/format";

const STATUS_OPTIONS: { value: TicketStatus; label: string }[] = [
  { value: "open", label: "Aberta" },
  { value: "in_progress", label: "Em curso" },
  { value: "resolved", label: "Resolvida" },
  { value: "closed", label: "Encerrada" },
];

export function SupportPage() {
  const query = useQuery({ queryKey: ["admin", "support"], queryFn: adminApi.support });
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<AdminTicket | null>(null);
  const [status, setStatus] = useState<TicketStatus>("open");

  const mutation = useMutation({
    mutationFn: () => {
      if (!selected) return Promise.reject(new Error("Nenhuma ocorrência seleccionada."));
      return adminApi.updateTicket(selected.id, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "support"] });
      setSelected(null);
    },
  });

  function openTicket(ticket: AdminTicket) {
    setSelected(ticket);
    setStatus(ticket.status as TicketStatus);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <>
      <PageHeader
        title="Denúncias e ocorrências"
        description="Registos de suporte e respectivo estado."
      />

      {query.isPending ? <LoadingState /> : null}
      {query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess && query.data.length === 0 ? (
        <EmptyState title="Sem ocorrências" description="Não existem registos de suporte." />
      ) : null}
      {query.isSuccess && query.data.length > 0 ? (
        <DataTable head={["Assunto", "Utilizador", "Estado", "Criada em", "Acção"]}>
          {query.data.map((ticket) => (
            <tr key={ticket.id}>
              <td className={`${CELL_CLASS} font-medium`}>{ticket.subject}</td>
              <td className={CELL_CLASS}>
                {ticket.user ? (
                  <>
                    <span className="block">{ticket.user.fullName}</span>
                    <span className="block text-xs text-ink/50">{ticket.user.email}</span>
                  </>
                ) : (
                  "—"
                )}
              </td>
              <td className={CELL_CLASS}>
                <StatusBadge value={ticket.status} />
              </td>
              <td className={`${CELL_CLASS} whitespace-nowrap text-ink/60`}>
                {formatDate(ticket.createdAt)}
              </td>
              <td className={CELL_CLASS}>
                <button
                  type="button"
                  onClick={() => openTicket(ticket)}
                  className="rounded-lg border border-primary px-3 py-1.5 text-xs font-medium text-primary"
                >
                  Gerir
                </button>
              </td>
            </tr>
          ))}
        </DataTable>
      ) : null}

      {selected ? (
        <section
          className="mt-5 rounded-xl border border-line bg-white p-5"
          aria-labelledby="ticket-title"
        >
          <h2 id="ticket-title" className="text-base font-semibold">
            {selected.subject}
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink/70">{selected.description}</p>
          <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap items-end gap-3">
            <label className="block text-sm font-medium">
              Estado
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as TicketStatus)}
                className="mt-1.5 block rounded-lg border border-line bg-white px-3 py-2 text-sm"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={mutation.isPending || status === selected.status}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {mutation.isPending ? "A guardar…" : "Guardar estado"}
            </button>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink/70"
            >
              Cancelar
            </button>
          </form>
          {mutation.isError ? (
            <InlineNotice tone="error">{errorMessage(mutation.error)}</InlineNotice>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
