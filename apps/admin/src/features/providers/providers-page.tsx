import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent } from "react";
import {
  adminApi,
  type PendingVerification,
  type VerificationDecision,
} from "../../shared/api/admin-api";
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

const fieldClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-primary";

export function ProvidersPage() {
  const query = useQuery({
    queryKey: ["admin", "verifications", "pending"],
    queryFn: adminApi.pendingVerifications,
  });
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<PendingVerification | null>(null);
  const [decision, setDecision] = useState<VerificationDecision>("approved");
  const [note, setNote] = useState("");

  const mutation = useMutation({
    mutationFn: () => {
      if (!selected) return Promise.reject(new Error("Nenhuma verificação seleccionada."));
      return adminApi.reviewVerification(selected.id, decision, note.trim() || undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "verifications"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
      setSelected(null);
      setNote("");
    },
  });

  function openReview(item: PendingVerification) {
    setSelected(item);
    setDecision("approved");
    setNote("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <>
      <PageHeader
        title="Profissionais"
        description="Validação da documentação submetida por profissionais."
      />

      {query.isPending ? <LoadingState /> : null}
      {query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess && query.data.length === 0 ? (
        <EmptyState
          title="Sem verificações pendentes"
          description="Não existe documentação aguardando análise."
        />
      ) : null}
      {query.isSuccess && query.data.length > 0 ? (
        <DataTable
          head={["Profissional", "E-mail", "Documento", "Submetido em", "Estado", "Análise"]}
        >
          {query.data.map((item) => (
            <tr key={item.id}>
              <td className={`${CELL_CLASS} font-medium`}>{item.provider.displayName}</td>
              <td className={CELL_CLASS}>{item.provider.user.email}</td>
              <td className={CELL_CLASS}>
                <a
                  href={item.documentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline underline-offset-2"
                >
                  {item.documentType}
                </a>
              </td>
              <td className={`${CELL_CLASS} whitespace-nowrap text-ink/60`}>
                {formatDate(item.createdAt)}
              </td>
              <td className={CELL_CLASS}>
                <StatusBadge value={item.status} />
              </td>
              <td className={CELL_CLASS}>
                <button
                  type="button"
                  onClick={() => openReview(item)}
                  className="rounded-lg border border-primary px-3 py-1.5 text-xs font-medium text-primary"
                >
                  Analisar
                </button>
              </td>
            </tr>
          ))}
        </DataTable>
      ) : null}

      {selected ? (
        <section
          className="mt-5 rounded-xl border border-line bg-white p-5"
          aria-labelledby="review-title"
        >
          <h2 id="review-title" className="text-base font-semibold">
            Analisar verificação — {selected.provider.displayName}
          </h2>
          <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Decisão
              <select
                value={decision}
                onChange={(event) => setDecision(event.target.value as VerificationDecision)}
                className={`mt-1.5 ${fieldClass}`}
              >
                <option value="approved">Aprovar perfil</option>
                <option value="rejected">Rejeitar documentação</option>
              </select>
            </label>
            <label className="block text-sm font-medium">
              Nota (opcional)
              <textarea
                value={note}
                maxLength={500}
                rows={2}
                onChange={(event) => setNote(event.target.value)}
                className={`mt-1.5 resize-y ${fieldClass}`}
              />
            </label>
            <div className="flex items-center gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={mutation.isPending}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {mutation.isPending ? "A guardar…" : "Confirmar decisão"}
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink/70"
              >
                Cancelar
              </button>
            </div>
          </form>
          {mutation.isError ? (
            <InlineNotice tone="error">{errorMessage(mutation.error)}</InlineNotice>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
