import { router } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { AppBar, Body, DesignScreen, Eyebrow, Page, RowLink, Stat, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { bookingStatusLabel } from "../../../shared/utils/bookings";
import { formatKz } from "../../../shared/utils/services";

export default function AdminRelatorios() {
  const report = useApiQuery(["admin", "report"], adminApi.report);
  const data = report.data;
  const maxBookingCount = Math.max(1, ...(data?.bookingsByStatus.map((row) => row.count) ?? []));

  return (
    <DesignScreen>
      <AppBar title="Relatórios" />
      <Page>
        <Title>Decisões com contexto.</Title>
        <Eyebrow className="mt-3">Operação actual · Luanda</Eyebrow>

        {report.isLoading ? <View className="mt-5"><SkeletonList rows={4} /></View> : null}
        {report.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(report.error, "Não foi possível carregar o relatório.")}
              onRetry={() => void report.refetch()}
            />
          </View>
        ) : null}

        {data ? (
          <>
            <View className="mt-4 flex-row gap-3">
              <Stat value={String(data.completedBookings)} label="Serviços concluídos" />
              <Stat value={formatKz(data.agreedValueKz)} label="Valor acordado" />
            </View>
            <View className="mt-3 flex-row gap-3">
              <Stat value={formatKz(data.paidValueKz)} label="Valor pago" />
              <Stat value={String(data.providers.approved)} label="Profissionais aprovados" />
            </View>
            <View className="mt-3 flex-row gap-3">
              <Stat value={String(data.requests.open)} label={`Pedidos abertos (${data.requests.total})`} />
              <Stat value={String(data.proposals.accepted)} label={`Propostas aceites (${data.proposals.total})`} />
            </View>

            <Text className="mt-6 text-[15px] font-body-semibold text-ink">Reservas por estado</Text>
            {data.bookingsByStatus.length === 0 ? (
              <Body className="mt-2 text-muted">Ainda não há reservas registadas.</Body>
            ) : (
              <View className="mt-3 flex-row items-end gap-2 rounded-2xl bg-surface p-4">
                {data.bookingsByStatus.map((row) => (
                  <View key={row.status} className="flex-1 items-center justify-end">
                    <Text className="mb-1 text-[11px] font-body-semibold text-primary">{row.count}</Text>
                    <View
                      className="w-9 rounded-t-[6px] bg-primary"
                      style={{ height: 16 + Math.round((row.count / maxBookingCount) * 72) }}
                    />
                    <Text className="mt-2 text-center text-[11px] text-muted font-body" numberOfLines={2}>
                      {bookingStatusLabel(row.status)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <Body className="mt-3 text-muted">
              {data.providers.pendingVerification} perfis aguardam verificação. A comissão da plataforma não é
              calculada neste relatório.
            </Body>
          </>
        ) : null}

        <View className="mt-4">
          <RowLink
            title="Moderação e denúncias"
            subtitle="Casos abertos e resolvidos"
            onPress={() => router.push(routeFor("A09"))}
          />
          <RowLink
            title="Verificações"
            subtitle="Perfis pendentes de análise"
            onPress={() => router.push(routeFor("A06"))}
          />
          <RowLink
            title="Gestão da plataforma"
            subtitle="Pessoas, profissionais e catálogo"
            onPress={() => router.push(routeFor("A02"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
