import { colors } from "../../../theme/tokens";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Icon } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { useSessionStore } from "../../../store/sessionStore";

const tabs = ["Em aberto", "Concluídos"] as const;

function formatRequestDate(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const [year, month, day] = datePart.split("-");
  if (!year || !month || !day) return isoDate;
  const parsed = new Date(`${year}-${month}-${day}T12:00:00Z`);
  const weekdays = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const weekday = weekdays[parsed.getUTCDay()] ?? "";
  const monthAbbr = months[Number(month) - 1] ?? month;
  const suffix = Number(year) !== new Date().getFullYear() ? ` ${year}` : "";
  return `${weekday}, ${Number(day)} ${monthAbbr}${suffix}`;
}

export default function ClientOsMeusPedidos() {
  const token = useSessionStore((state) => state.accessToken);
  const [active, setActive] = useState<(typeof tabs)[number]>("Em aberto");

  const openRequests = usePaginatedQuery(
    ["requests", "mine", "open"],
    (page) => requestsApi.mine({ status: "open", ...page }),
    { enabled: Boolean(token) },
  );
  const closedRequests = usePaginatedQuery(
    ["requests", "mine", "closed"],
    (page) => requestsApi.mine({ status: "closed", ...page }),
    { enabled: Boolean(token) },
  );

  const activeRequests = active === "Em aberto" ? openRequests : closedRequests;
  const items = activeRequests.items;
  const status = active === "Em aberto" ? "open" : "closed";

  const openLabel = openRequests.isLoading ? "Em aberto" : `Em aberto · ${openRequests.total}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100, alignItems: "center" }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: "100%", maxWidth: 480, paddingHorizontal: 20 }}>
          {/* Header */}
          <View style={{ height: 56, flexDirection: "row", alignItems: "center" }}>
            <Text style={{ fontSize: 16, color: colors.ink }}>Os meus pedidos</Text>
          </View>

          {/* Segmented control */}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: colors.tile,
              borderRadius: 14,
              padding: 4,
              gap: 4,
            }}
          >
            {tabs.map((tab) => {
              const selected = tab === active;
              const label = tab === "Em aberto" ? openLabel : tab;
              return (
                <Pressable
                  key={tab}
                  accessibilityRole="button"
                  onPress={() => setActive(tab)}
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 11,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: selected ? colors.surface : "transparent",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      color: selected ? colors.primaryDark : colors.muted,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {activeRequests.isLoading ? <View style={{ marginTop: 20 }}><SkeletonList rows={3} /></View> : null}

          <ErrorMessage
            message={activeRequests.error ? errorMessage(activeRequests.error, "Não foi possível carregar os pedidos.") : null}
            onRetry={() => void activeRequests.refetch()}
          />

          {!token ? (
            <View style={{ marginTop: 16, backgroundColor: colors.tile, borderRadius: 12, padding: 16 }}>
              <Text style={{ fontSize: 14, color: colors.primaryDark }}>Inicia sessão para consultar os teus pedidos.</Text>
            </View>
          ) : null}

          {token && !activeRequests.isLoading && !activeRequests.error && items.length === 0 ? (
            <View style={{ marginTop: 24, alignItems: "center", paddingHorizontal: 8 }}>
              <Text style={{ fontSize: 15, color: colors.muted, textAlign: "center" }}>
                {status === "open" ? "Ainda não tens pedidos em aberto" : "Ainda não tens pedidos concluídos"}
              </Text>
            </View>
          ) : null}

          <View style={{ marginTop: 16, gap: 12 }}>
            {items.map((request) => {
              const proposalCount = request._count.proposals;
              const hasProposals = proposalCount >= 1;
              return (
                <Pressable
                  key={request.id}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: String(routeFor("C23")), params: { requestId: request.id } })}
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    padding: 16,
                  }}
                >
                  {/* Line 1 */}
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <Text numberOfLines={2} style={{ flex: 1, fontSize: 17, color: colors.ink }}>
                      {request.title}
                    </Text>
                    <Icon name="chevronRight" size={20} tint={colors.muted} />
                  </View>

                  {/* Line 2 chip */}
                  <View style={{ marginTop: 8, alignSelf: "flex-start" }}>
                    <View style={{ backgroundColor: colors.tile, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 }}>
                      <Text style={{ fontSize: 13, color: colors.primaryDark,}}>{request.category.name}</Text>
                    </View>
                  </View>

                  {/* Line 3 */}
                  <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center", gap: 16 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <Icon name="pin" size={14} tint={colors.muted} />
                      <Text style={{ fontSize: 14, color: colors.muted }}>
                        {request.neighborhood || request.city}
                      </Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <Icon name="calendar" size={14} tint={colors.muted} />
                      <Text style={{ fontSize: 14, color: colors.muted }}>{formatRequestDate(request.desiredDate)}</Text>
                    </View>
                  </View>

                  {/* Footer */}
                  <View
                    style={{
                      marginTop: 14,
                      paddingTop: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    {status === "open" ? (
                      proposalCount === 0 ? (
                        <View style={{ backgroundColor: colors.tileStrong, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                          <Text style={{ fontSize: 13, color: colors.muted }}>Sem propostas ainda</Text>
                        </View>
                      ) : (
                        <>
                          <View style={{ backgroundColor: colors.primaryDark, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                            <Text style={{ fontSize: 13, color: colors.surface }}>
                              {proposalCount === 1 ? "1 proposta" : `${proposalCount} propostas`}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 14, color: colors.primaryDark }}>Ver propostas</Text>
                        </>
                      )
                    ) : (
                      <View style={{ backgroundColor: colors.tile, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                        <Text style={{ fontSize: 13, color: colors.primaryDark }}>Concluído</Text>
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>

          {activeRequests.hasMore ? (
            <Pressable
              accessibilityRole="button"
             
              onPress={activeRequests.loadMore}
              style={{
                marginTop: 12,
                height: 48,
                borderRadius: 12,
                backgroundColor: colors.tile,
                alignItems: "center",
                justifyContent: "center",
                opacity: activeRequests.isFetchingNextPage ? 0.6 : 1,
              }}
            >
              <Text style={{ fontSize: 14, color: colors.primaryDark }}>
                {activeRequests.isFetchingNextPage ? "A carregar…" : "Carregar mais"}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
