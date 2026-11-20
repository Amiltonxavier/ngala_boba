import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../../shared/api/admin-api";
import { errorMessage } from "../../shared/api/api-client";
import { CELL_CLASS, DataTable } from "../../shared/components/data-table";
import { EmptyState, ErrorState, LoadingState } from "../../shared/components/data-state";
import { PageHeader } from "../../shared/components/page-header";
import { StatusBadge } from "../../shared/components/status-badge";
import { MODALITY_LABEL } from "../../shared/constants/labels";
import { formatDate, formatKz } from "../../shared/utils/format";

export function BookingPage() {
  const query = useQuery({ queryKey: ["admin", "bookings"], queryFn: adminApi.bookings });

  return (
    <>
      <PageHeader title="Reservas" description="Acompanhamento das reservas da plataforma." />

      {query.isPending ? <LoadingState /> : null}
      {query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess && query.data.length === 0 ? (
        <EmptyState title="Sem reservas" description="Ainda não foram registadas reservas." />
      ) : null}
      {query.isSuccess && query.data.length > 0 ? (
        <DataTable
          head={[
            "Referência",
            "Cliente",
            "Profissional",
            "Início",
            "Modalidade",
            "Estado",
            "Total",
          ]}
        >
          {query.data.map((booking) => (
            <tr key={booking.id}>
              <td className={`${CELL_CLASS} font-medium`}>{booking.reference}</td>
              <td className={CELL_CLASS}>
                <span className="block">{booking.customer.fullName}</span>
                <span className="block text-xs text-ink/50">{booking.customer.email}</span>
              </td>
              <td className={CELL_CLASS}>{booking.provider?.displayName ?? "—"}</td>
              <td className={`${CELL_CLASS} whitespace-nowrap`}>{formatDate(booking.startsAt)}</td>
              <td className={CELL_CLASS}>{MODALITY_LABEL[booking.modality] ?? booking.modality}</td>
              <td className={CELL_CLASS}>
                <StatusBadge value={booking.status} />
              </td>
              <td className={`${CELL_CLASS} whitespace-nowrap font-medium`}>
                {formatKz(booking.totalKz)}
              </td>
            </tr>
          ))}
        </DataTable>
      ) : null}
    </>
  );
}
