import { useState } from "react";
import { router } from "expo-router";
import { View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { AppBar, Body, DesignField, DesignScreen, Page, PrimaryButton, PersonRow, RowLink, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi, type AdminUser } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { accountStatusLabel, adminRoleLabel, providerProfileStatusLabel } from "../../../shared/utils/admin";

export default function AdminProfissionais() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const professionals = usePaginatedQuery<AdminUser>(
    ["admin", "users", "provider", query],
    ({ limit, cursor }) =>
      adminApi.users({ limit, cursor, role: "provider", ...(query.trim() ? { q: query.trim() } : {}) }),
  );

  return (
    <DesignScreen>
      <AppBar title="Profissionais" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Talento com confiança.</Title>

        <DesignField
          className="mt-4"
          label="Pesquisar profissional"
          placeholder="Nome ou especialidade"
          value={search}
          onChangeText={setSearch}
        />
        <PrimaryButton
          label="Pesquisar"
          className="mt-3"
          onPress={() => setQuery(search)}
        />

        {professionals.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}

        {professionals.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(professionals.error, "Não foi possível carregar os profissionais.")}
              onRetry={() => void professionals.refetch()}
            />
          </View>
        ) : null}

        {!professionals.isLoading && !professionals.error && professionals.items.length === 0 ? (
          <Body className="mt-4 text-muted">
            {query.trim()
              ? `Sem profissionais para “${query.trim()}”.`
              : "Ainda não há profissionais registados."}
          </Body>
        ) : null}

        <View className="mt-4">
          {professionals.items.map((user) => {
            const provider = user.provider;
            return (
              <PersonRow
                key={user.id}
                name={provider?.displayName ?? user.fullName}
                meta={
                  provider
                    ? `${providerProfileStatusLabel(provider.isVerified)} · ${accountStatusLabel(user.isVerified)}`
                    : accountStatusLabel(user.isVerified)
                }
                rating={`${adminRoleLabel(user.role)} · ${user.email}`}
                onPress={
                  provider && !provider.isVerified
                    ? () => router.push(routeFor("A06"))
                    : undefined
                }
              />
            );
          })}
        </View>

        {professionals.hasMore ? (
          <RowLink
            title={professionals.isFetchingNextPage ? "A carregar…" : "Ver mais profissionais"}
            subtitle={`${professionals.total} registos`}
            onPress={professionals.loadMore}
          />
        ) : null}

        <View className="mt-4">
          <RowLink
            title="Verificações pendentes"
            subtitle="Processos por analisar"
            onPress={() => router.push(routeFor("A06"))}
          />
          <RowLink
            title="Gestão de utilizadores"
            subtitle="Todos os perfis"
            onPress={() => router.push(routeFor("A02"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
