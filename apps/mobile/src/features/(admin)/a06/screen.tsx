import { router } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { AppBar, Body, Banner, DesignScreen, Page, RowLink, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi, type AdminVerification } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { documentTypeLabel, pendingVerificationsLabel } from "../../../shared/utils/admin";

export default function AdminVerificacoes() {
  const queue = usePaginatedQuery<AdminVerification>(
    ["admin", "verifications", "pending"],
    ({ limit, cursor }) => adminApi.pendingVerifications({ limit, cursor }),
  );

  return (
    <DesignScreen>
      <AppBar title="Verificações" />
      <Page>
        <Title>Confiança começa aqui.</Title>

        <Body className="mt-2 text-muted">
          {queue.data ? pendingVerificationsLabel(queue.total) : "Processos pendentes de análise."}
        </Body>

        {queue.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}

        {queue.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(queue.error, "Não foi possível carregar a fila.")}
              onRetry={() => void queue.refetch()}
            />
          </View>
        ) : null}

        {!queue.isLoading && !queue.error && queue.items.length === 0 ? (
          <Body className="mt-4 text-muted">
            Sem processos pendentes. Todas as análises estão concluídas.
          </Body>
        ) : null}

        <View className="mt-4">
          {queue.items.map((verification) => (
            <RowLink
              key={verification.id}
              title={verification.provider.displayName}
              subtitle={`${documentTypeLabel(verification.documentType)} · ${new Date(verification.createdAt).toLocaleDateString("pt-AO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`}
              onPress={() =>
                router.push({
                  pathname: routeFor("A07") as string,
                  params: { id: verification.id },
                })
              }
            />
          ))}
        </View>

        {queue.hasMore ? (
          <RowLink
            title={queue.isFetchingNextPage ? "A carregar…" : "Ver mais processos"}
            subtitle={`${queue.total} registos`}
            onPress={queue.loadMore}
          />
        ) : null}

        <View className="mt-4">
          <RowLink
            title="Gestão de utilizadores"
            subtitle="Pessoas e perfis da comunidade"
            onPress={() => router.push(routeFor("A02"))}
          />
        </View>

        <Banner className="mt-1">
          Consulta apenas os dados necessários. Todas as decisões ficam registadas.
        </Banner>
      </Page>
    </DesignScreen>
  );
}
