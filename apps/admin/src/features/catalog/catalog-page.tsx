import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../../shared/api/admin-api";
import { errorMessage } from "../../shared/api/api-client";
import { CELL_CLASS, DataTable } from "../../shared/components/data-table";
import { EmptyState, ErrorState, LoadingState } from "../../shared/components/data-state";
import { PageHeader } from "../../shared/components/page-header";
import { StatusBadge } from "../../shared/components/status-badge";
import { MODALITY_LABEL } from "../../shared/constants/labels";
import { formatDate, formatKz } from "../../shared/utils/format";

export function CatalogPage() {
  const categories = useQuery({ queryKey: ["admin", "categories"], queryFn: adminApi.categories });
  const services = useQuery({ queryKey: ["admin", "services"], queryFn: adminApi.services });

  return (
    <>
      <PageHeader
        title="Categorias e serviços"
        description="Consulta do catálogo activo da plataforma."
      />

      <section aria-labelledby="categories-title" className="mb-8">
        <h2 id="categories-title" className="mb-3 text-lg font-semibold">
          Categorias
        </h2>
        {categories.isPending ? <LoadingState /> : null}
        {categories.isError ? (
          <ErrorState
            message={errorMessage(categories.error)}
            onRetry={() => void categories.refetch()}
          />
        ) : null}
        {categories.isSuccess && categories.data.length === 0 ? (
          <EmptyState title="Sem categorias" description="Ainda não existem categorias activas." />
        ) : null}
        {categories.isSuccess && categories.data.length > 0 ? (
          <DataTable head={["Nome", "Slug", "Serviços", "Estado"]}>
            {categories.data.map((category) => (
              <tr key={category.id}>
                <td className={`${CELL_CLASS} font-medium`}>{category.name}</td>
                <td className={`${CELL_CLASS} text-ink/60`}>{category.slug}</td>
                <td className={CELL_CLASS}>{category._count.services}</td>
                <td className={CELL_CLASS}>
                  <StatusBadge value={category.isActive ? "active" : "inactive"} />
                </td>
              </tr>
            ))}
          </DataTable>
        ) : null}
      </section>

      <section aria-labelledby="services-title">
        <h2 id="services-title" className="mb-3 text-lg font-semibold">
          Serviços
        </h2>
        {services.isPending ? <LoadingState /> : null}
        {services.isError ? (
          <ErrorState
            message={errorMessage(services.error)}
            onRetry={() => void services.refetch()}
          />
        ) : null}
        {services.isSuccess && services.data.length === 0 ? (
          <EmptyState title="Sem serviços" description="Ainda não existem serviços activos." />
        ) : null}
        {services.isSuccess && services.data.length > 0 ? (
          <DataTable
            head={[
              "Serviço",
              "Categoria",
              "Profissional",
              "Preço",
              "Duração",
              "Modalidades",
              "Criação",
            ]}
          >
            {services.data.map((service) => (
              <tr key={service.id}>
                <td className={`${CELL_CLASS} font-medium`}>{service.name}</td>
                <td className={CELL_CLASS}>{service.category?.name ?? "—"}</td>
                <td className={CELL_CLASS}>{service.provider?.displayName ?? "—"}</td>
                <td className={`${CELL_CLASS} whitespace-nowrap`}>{formatKz(service.priceKz)}</td>
                <td className={`${CELL_CLASS} whitespace-nowrap`}>{service.durationMinutes} min</td>
                <td className={CELL_CLASS}>
                  {service.modalities
                    .map((modality) => MODALITY_LABEL[modality] ?? modality)
                    .join(", ")}
                </td>
                <td className={`${CELL_CLASS} whitespace-nowrap text-ink/60`}>
                  {formatDate(service.createdAt)}
                </td>
              </tr>
            ))}
          </DataTable>
        ) : null}
      </section>

      <p className="mt-6 text-xs text-ink/50">
        A edição do catálogo não está disponível neste painel.
      </p>
    </>
  );
}
