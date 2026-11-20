import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../../shared/api/admin-api";
import { errorMessage } from "../../shared/api/api-client";
import { ErrorState, LoadingState } from "../../shared/components/data-state";
import { PageHeader } from "../../shared/components/page-header";
import { formatKz } from "../../shared/utils/format";

export function OverviewPage() {
  const query = useQuery({ queryKey: ["admin", "overview"], queryFn: adminApi.overview });

  const metrics = query.data
    ? [
        { label: "Utilizadores", value: String(query.data.users), hint: "Contas registadas" },
        {
          label: "Profissionais",
          value: String(query.data.providers),
          hint: `${query.data.verifiedProviders} verificado(s)`,
        },
        { label: "Reservas", value: String(query.data.bookings), hint: "Total na plataforma" },
        { label: "Pedidos", value: String(query.data.requests), hint: "Pedidos sob demanda" },
        { label: "Comissões", value: formatKz(query.data.commissionKz), hint: "Acumuladas" },
        {
          label: "Avaliação média",
          value: query.data.averageRating.toLocaleString("pt-AO", { minimumFractionDigits: 1 }),
          hint: "De 5 estrelas",
        },
      ]
    : [];

  return (
    <>
      <PageHeader title="Visão geral" description="Indicadores operacionais da plataforma." />

      {query.isPending ? <LoadingState /> : null}
      {query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map((metric) => (
              <article key={metric.label} className="rounded-xl border border-line bg-white p-5">
                <p className="text-sm text-ink/60">{metric.label}</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{metric.value}</p>
                <p className="mt-1 text-xs text-ink/50">{metric.hint}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 text-xs text-ink/50">
            Os valores são calculados pela API e actualizados a cada consulta.
          </p>
        </>
      ) : null}
    </>
  );
}
