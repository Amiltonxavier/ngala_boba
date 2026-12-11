import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Icon } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { useSessionStore } from "../../../store/sessionStore";
import { useDrawerStore } from "../../../store/drawerStore";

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
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FAF8F4" }} edges={["top"]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100, alignItems: "center" }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: "100%", maxWidth: 480, paddingHorizontal: 20 }}>
          {/* Header */}
          <View style={{ height: 56, flexDirection: "row", alignItems: "center" }}>
            <Text style={{ fontSize: 16, fontWeight: "700", color: "#1B2B24" }}>Os meus pedidos</Text>
          </View>

          {/* Segmented control */}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: "#E6EFE9",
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
                    backgroundColor: selected ? "#FFFFFF" : "transparent",
                    shadowColor: selected ? "#000" : undefined,
                    shadowOffset: selected ? { width: 0, height: 1 } : undefined,
                    shadowOpacity: selected ? 0.08 : undefined,
                    shadowRadius: selected ? 2 : undefined,
                    elevation: selected ? 1 : 0,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: selected ? "#24503F" : "#4F5B54",
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {activeRequests.isLoading ? <ActivityIndicator style={{ marginTop: 20 }} /> : null}

          <ErrorMessage
            message={activeRequests.error ? errorMessage(activeRequests.error, "Não foi possível carregar os pedidos.") : null}
            onRetry={() => void activeRequests.refetch()}
          />

          {!token ? (
            <View style={{ marginTop: 16, backgroundColor: "#E6EFE9", borderRadius: 12, padding: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: "#24503F" }}>Inicia sessão para consultar os teus pedidos.</Text>
            </View>
          ) : null}

          {token && !activeRequests.isLoading && !activeRequests.error && items.length === 0 ? (
            <View style={{ marginTop: 24, alignItems: "center", paddingHorizontal: 8 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: "#4F5B54", textAlign: "center" }}>
                {status === "open" ? "Ainda não tens pedidos em aberto" : "Ainda não tens pedidos concluídos"}
              </Text>
              {status === "open" ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => useDrawerStore.getState().openRequest()}
                  style={{
                    marginTop: 16,
                    height: 48,
                    paddingHorizontal: 24,
                    borderRadius: 12,
                    backgroundColor: "#24503F",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 15, fontWeight: "700", color: "#FFFFFF" }}>Criar pedido</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View style={{ marginTop: 16, gap: 12 }}>
            {items.map((request) => {
              const proposalCount = request._count.proposals;
              const hasProposals = proposalCount >= 1;
              const cardBorder = hasProposals && status === "open" ? "#9DB8AB" : "#ECE7DE";
              return (
                <Pressable
                  key={request.id}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: String(routeFor("C23")), params: { requestId: request.id } })}
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderWidth: 1,
                    borderColor: cardBorder,
                    borderRadius: 16,
                    padding: 16,
                  }}
                >
                  {/* Line 1 */}
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <Text numberOfLines={2} style={{ flex: 1, fontSize: 17, fontWeight: "700", color: "#1B2B24" }}>
                      {request.title}
                    </Text>
                    <Text style={{ fontSize: 20, color: "#4F5B54" }}>›</Text>
                  </View>

                  {/* Line 2 chip */}
                  <View style={{ marginTop: 8, alignSelf: "flex-start" }}>
                    <View style={{ backgroundColor: "#E6EFE9", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 }}>
                      <Text style={{ fontSize: 13, color: "#24503F", fontWeight: "600" }}>{request.category.name}</Text>
                    </View>
                  </View>

                  {/* Line 3 */}
                  <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center", gap: 16 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <Icon name="pin" size={14} tint="#4F5B54" />
                      <Text style={{ fontSize: 14, color: "#4F5B54" }}>
                        {request.neighborhood || request.city}
                      </Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <Icon name="calendar" size={14} tint="#4F5B54" />
                      <Text style={{ fontSize: 14, color: "#4F5B54" }}>{formatRequestDate(request.desiredDate)}</Text>
                    </View>
                  </View>

                  {/* Footer */}
                  <View
                    style={{
                      marginTop: 14,
                      paddingTop: 12,
                      borderTopWidth: 1,
                      borderTopColor: "#F0ECE4",
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    {status === "open" ? (
                      proposalCount === 0 ? (
                        <View style={{ backgroundColor: "#F0ECE4", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                          <Text style={{ fontSize: 13, fontWeight: "700", color: "#4F5B54" }}>Sem propostas ainda</Text>
                        </View>
                      ) : (
                        <>
                          <View style={{ backgroundColor: "#24503F", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                            <Text style={{ fontSize: 13, fontWeight: "700", color: "#FFFFFF" }}>
                              {proposalCount === 1 ? "1 proposta" : `${proposalCount} propostas`}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 14, fontWeight: "700", color: "#24503F" }}>Ver propostas ›</Text>
                        </>
                      )
                    ) : (
                      <View style={{ backgroundColor: "#E6EFE9", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                        <Text style={{ fontSize: 13, fontWeight: "700", color: "#24503F" }}>Concluído</Text>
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
              disabled={activeRequests.isFetchingNextPage}
              onPress={activeRequests.loadMore}
              style={{
                marginTop: 12,
                height: 48,
                borderRadius: 12,
                backgroundColor: "#E6EFE9",
                alignItems: "center",
                justifyContent: "center",
                opacity: activeRequests.isFetchingNextPage ? 0.6 : 1,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: "600", color: "#24503F" }}>
                {activeRequests.isFetchingNextPage ? "A carregar…" : "Carregar mais"}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
