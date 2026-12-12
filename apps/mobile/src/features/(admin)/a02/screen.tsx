import { useState } from "react";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { AppBar, Body, DesignField, DesignScreen, Page, PrimaryButton, RowLink, Segmented, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi, type AdminUser } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { adminUserMetaLine } from "../../../shared/utils/admin";

const SEGMENTS = ["Clientes", "Profissionais"] as const;
type Segment = (typeof SEGMENTS)[number];

export default function AdminUtilizadores() {
  const [segment, setSegment] = useState<Segment>("Clientes");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const role = segment === "Clientes" ? "customer" : "provider";
  const users = usePaginatedQuery<AdminUser>(
    ["admin", "users", role, query],
    ({ limit, cursor }) =>
      adminApi.users({ limit, cursor, role, ...(query.trim() ? { q: query.trim() } : {}) }),
  );

  return (
    <DesignScreen>
      <AppBar title="Utilizadores" />
      <Page>
        <Title>Pessoas da comunidade.</Title>

        <DesignField
          className="mt-4"
          label="Pesquisar utilizador"
          placeholder="Nome ou e-mail"
          value={search}
          onChangeText={setSearch}
        />
        <PrimaryButton
          label="Pesquisar"
          className="mt-3"
          onPress={() => setQuery(search)}
        />

        <View className="mt-4">
          <Segmented
            items={[...SEGMENTS]}
            active={segment}
            onChange={(item) => setSegment(item as Segment)}
          />
        </View>

        {users.isLoading ? <View className="mt-5"><SkeletonList rows={4} /></View> : null}

        {users.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(users.error, "Não foi possível carregar os utilizadores.")}
              onRetry={() => void users.refetch()}
            />
          </View>
        ) : null}

        {!users.isLoading && !users.error && users.items.length === 0 ? (
          <Body className="mt-4 text-muted">
            {query.trim()
              ? `Sem ${segment.toLowerCase()} para “${query.trim()}”.`
              : "Ainda não há utilizadores nesta lista."}
          </Body>
        ) : null}

        <View className="mt-4">
          {users.items.map((user) => (
            <RowLink
              key={user.id}
              title={user.provider?.displayName ?? user.fullName}
              subtitle={`${adminUserMetaLine(user)} · ${user.email}`}
            />
          ))}
        </View>

        {users.hasMore ? (
          <RowLink
            title={users.isFetchingNextPage ? "A carregar…" : "Ver mais utilizadores"}
            subtitle={`${users.total} registos`}
            onPress={users.loadMore}
          />
        ) : null}

        <View className="mt-4">
          <RowLink
            title="Gerir profissionais"
            subtitle="Verificação e estado dos perfis"
            onPress={() => router.push(routeFor("A03"))}
          />
          <RowLink
            title="Fila de verificações"
            subtitle="Processos pendentes"
            onPress={() => router.push(routeFor("A06"))}
          />
          <RowLink
            title="Categorias e serviços"
            subtitle="Organizar o marketplace"
            onPress={() => router.push(routeFor("A05"))}
          />
          <RowLink
            title="Reservas e pedidos"
            subtitle="Pesquisar e acompanhar"
            onPress={() => router.push(routeFor("A08"))}
          />
          <RowLink
            title="Moderação e denúncias"
            subtitle="Casos abertos e resolvidos"
            onPress={() => router.push(routeFor("A09"))}
          />
          <RowLink
            title="Relatórios operacionais"
            subtitle="Reservas, pedidos e comunidade"
            onPress={() => router.push(routeFor("A11"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
