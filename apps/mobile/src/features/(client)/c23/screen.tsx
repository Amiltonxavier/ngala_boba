import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Banner, Card, Icon } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import {
  averageRating,
  canAcceptProposal,
  proposalScheduleLabel,
  proposalStatusLabel,
  proposalValidityLabel,
} from "../../../shared/utils/proposals";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi, sharesApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ShareButton } from "../../../shared/components/ShareButton";
import { RequestImages } from "../../../shared/components/RequestImages";
import { LocationMap } from "../../../shared/components/LocationMap";
import { serviceModeLabel } from "../../../shared/utils/serviceMode";
import { showAlert } from "../../../shared/utils/alert";
import { confirmAction } from "../../../shared/utils/confirm";
import { buildShareText, shareExpiryLabel, whatsappShareUrl } from "../../../shared/utils/sharing";

function formatSummaryDate(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const [year, month, day] = datePart.split("-");
  if (!year || !month || !day) return isoDate;
  const parsed = new Date(`${year}-${month}-${day}T12:00:00Z`);
  const weekdays = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const weekday = weekdays[parsed.getUTCDay()] ?? "";
  const monthAbbr = months[Number(month) - 1] ?? month;
  const capitalised = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalised}, ${Number(day)} ${monthAbbr} ${year}`;
}

export default function ClientCompararPropostas() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  const request = useApiQuery(["request", requestId], () => requestsApi.get(requestId!), { enabled: Boolean(requestId) });
  const data = request.data;
  const proposals = data ? [...data.proposals].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending")) : [];

  const queryClient = useQueryClient();
  const links = useApiQuery(
    ["shares", "request", requestId],
    () => sharesApi.list("request", requestId!),
    { enabled: Boolean(requestId) && Boolean(data) },
  );

  const [sharing, setSharing] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  const handleShare = async () => {
    if (sharing || !data) return;
    setSharing(true);
    try {
      const link = await sharesApi.create({ kind: "request", targetId: data.id });
      void queryClient.invalidateQueries({ queryKey: ["shares", "request", data.id] });
      const text = buildShareText({ kind: "request", title: data.title, url: link.url });
      try {
        await Linking.openURL(whatsappShareUrl(text));
        setFallbackUrl(null);
      } catch {
        try {
          await Share.share({ message: text });
          setFallbackUrl(null);
        } catch {
          setFallbackUrl(link.url);
          showAlert("Link pronto", "Não foi possível abrir o WhatsApp nem a partilha do sistema. Copia o link que aparece no ecrã.");
        }
      }
    } catch (error) {
      showAlert("Não foi possível partilhar", errorMessage(error, "Tenta novamente dentro de instantes."));
    } finally {
      setSharing(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (revoking) return;
    const confirmed = await confirmAction("Revogar este link de partilha? Quem o tiver deixa de conseguir abri-lo.");
    if (!confirmed) return;
    setRevoking(id);
    try {
      await sharesApi.revoke(id);
      void queryClient.invalidateQueries({ queryKey: ["shares", "request", requestId] });
    } catch (error) {
      showAlert("Não foi possível revogar", errorMessage(error, "Tenta novamente dentro de instantes."));
    } finally {
      setRevoking(null);
    }
  };

  const proposalCount = data ? data.proposalCount ?? proposals.length : 0;
  const proposalCountLabel = proposalCount === 1 ? "1 proposta" : `${proposalCount} propostas`;

  const summaryRows = data
    ? [
        { icon: "calendar" as const, label: "Data pretendida", value: formatSummaryDate(data.desiredDate) },
        {
          icon: "pin" as const,
          label: "Zona",
          value: [data.neighborhood, data.city].filter(Boolean).join(", ") || data.location?.neighborhood || data.location?.city || "—",
        },
        { icon: "home" as const, label: "Onde", value: serviceModeLabel(data.serviceMode) },
      ]
    : [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FAF8F4" }} edges={["top"]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100, alignItems: "center" }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: "100%", maxWidth: 480, paddingHorizontal: 20 }}>
          {/* Top bar */}
          <View style={{ height: 56, flexDirection: "row", alignItems: "center" }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              onPress={() => router.push(routeFor("C22"))}
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <Icon name="back" tint="#24503F" />
            </Pressable>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: "700", color: "#1B2B24" }}>Propostas</Text>
            <View style={{ width: 44, height: 44 }} />
          </View>

          {request.isLoading ? <ActivityIndicator style={{ marginTop: 20 }} /> : null}

          <ErrorMessage
            message={
              request.error
                ? errorMessage(request.error, "Não foi possível carregar as propostas.")
                : !requestId
                  ? "Selecciona um pedido para consultar as propostas."
                  : null
            }
            onRetry={() => void request.refetch()}
          />

          {data ? (
            <>
              {/* Status row */}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    backgroundColor: data.status === "open" ? "#E6EFE9" : "#ECE7DE",
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "700", color: data.status === "open" ? "#24503F" : "#4F5B54" }}>
                    {data.status === "open" ? "● Aberto" : "● Concluído"}
                  </Text>
                </View>
                <Text style={{ fontSize: 14, color: "#4F5B54" }}>{proposalCountLabel}</Text>
              </View>

              {/* Title */}
              <Text
                numberOfLines={2}
                style={{ fontSize: 26, fontWeight: "700", color: "#1B2B24", marginTop: 16 }}
              >
                {data.title}
              </Text>

              {/* Summary card */}
              <View
                style={{
                  backgroundColor: "#FFFFFF",
                  borderWidth: 1,
                  borderColor: "#ECE7DE",
                  borderRadius: 16,
                  paddingVertical: 4,
                  paddingHorizontal: 16,
                  marginTop: 16,
                }}
              >
                {summaryRows.map((row, index) => (
                  <View
                    key={row.label}
                    style={{
                      height: 56,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      borderTopWidth: index === 0 ? 0 : 1,
                      borderTopColor: "#F0ECE4",
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <Icon name={row.icon} size={18} tint="#24503F" />
                      <Text style={{ fontSize: 14, color: "#4F5B54" }}>{row.label}</Text>
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: "700", color: "#1B2B24" }}>{row.value}</Text>
                  </View>
                ))}
              </View>

              {data.status === "closed" ? (
                <Banner className="mt-4">Este pedido já está concluído. As propostas pendentes deixaram de estar disponíveis.</Banner>
              ) : null}

              {proposals.length === 0 ? (
                <>
                  {/* Empty state */}
                  <View
                    style={{
                      marginTop: 20,
                      backgroundColor: "#FFFFFF",
                      borderWidth: 1,
                      borderColor: "#ECE7DE",
                      borderRadius: 16,
                      paddingVertical: 28,
                      paddingHorizontal: 24,
                      alignItems: "center",
                    }}
                  >
                    <View
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 28,
                        backgroundColor: "#E6EFE9",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon name="grid" size={24} tint="#24503F" />
                    </View>
                    <Text
                      style={{
                        marginTop: 16,
                        fontSize: 18,
                        fontWeight: "700",
                        color: "#1B2B24",
                        textAlign: "center",
                      }}
                    >
                      Ainda não recebeste propostas
                    </Text>
                    <Text
                      style={{
                        marginTop: 8,
                        fontSize: 15,
                        lineHeight: 23,
                        color: "#4F5B54",
                        textAlign: "center",
                      }}
                    >
                      O teu pedido está aberto. Quando um profissional enviar uma proposta, ela aparece aqui para a comparares.
                    </Text>
                  </View>

                  {/* Share section */}
                  <View style={{ marginTop: 28 }}>
                    <Text style={{ fontSize: 17, fontWeight: "700", color: "#1B2B24", marginBottom: 4 }}>
                      Quer receber propostas mais depressa?
                    </Text>
                    <Text style={{ fontSize: 14, color: "#4F5B54", marginBottom: 12 }}>
                      Partilha o pedido com profissionais que conheces.
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      disabled={sharing}
                      onPress={() => void handleShare()}
                      style={{
                        height: 52,
                        borderRadius: 14,
                        borderWidth: 2,
                        borderColor: "#24503F",
                        backgroundColor: "#FFFFFF",
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        opacity: sharing ? 0.6 : 1,
                      }}
                    >
                      <Icon name="chat" size={18} tint="#24503F" />
                      <Text style={{ fontSize: 16, fontWeight: "700", color: "#24503F" }}>
                        {sharing ? "A preparar link…" : "Partilhar no WhatsApp"}
                      </Text>
                    </Pressable>

                    {fallbackUrl ? (
                      <View style={{ marginTop: 12, borderRadius: 14, backgroundColor: "#E6EFE9", padding: 16 }}>
                        <Text style={{ fontSize: 13, fontWeight: "600", color: "#24503F" }}>Copia o link para partilhar:</Text>
                        <Text selectable style={{ marginTop: 8, fontSize: 13, color: "#4F5B54" }}>
                          {fallbackUrl}
                        </Text>
                      </View>
                    ) : null}

                    {links.data && links.data.length > 0 ? (
                      <View style={{ marginTop: 16 }}>
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "700",
                            color: "#4F5B54",
                            textTransform: "uppercase",
                            letterSpacing: 0.5,
                            marginBottom: 8,
                          }}
                        >
                          Links activos
                        </Text>
                        <View
                          style={{
                            backgroundColor: "#FFFFFF",
                            borderWidth: 1,
                            borderColor: "#ECE7DE",
                            borderRadius: 16,
                            paddingVertical: 4,
                            paddingHorizontal: 16,
                          }}
                        >
                          {links.data.map((link, index) => (
                            <View
                              key={link.id}
                              style={{
                                height: 56,
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "space-between",
                                borderTopWidth: index === 0 ? 0 : 1,
                                borderTopColor: "#F0ECE4",
                              }}
                            >
                              <Text style={{ flex: 1, fontSize: 13, color: "#4F5B54", marginRight: 12 }}>
                                Válido até {shareExpiryLabel(link.expiresAt)}
                              </Text>
                              <Pressable
                                accessibilityRole="button"
                                disabled={revoking === link.id}
                                onPress={() => void handleRevoke(link.id)}
                                style={{ height: 36, paddingHorizontal: 12, alignItems: "center", justifyContent: "center" }}
                              >
                                <Text style={{ fontSize: 13, fontWeight: "600", color: "#24503F" }}>
                                  {revoking === link.id ? "A revogar…" : "Revogar"}
                                </Text>
                              </Pressable>
                            </View>
                          ))}
                        </View>
                      </View>
                    ) : null}
                  </View>
                </>
              ) : (
                <>
                  {data ? <RequestImages images={data.images} className="mt-4" /> : null}
                  {data ? <LocationMap location={data.location} title="Zona do pedido" /> : null}

                  {proposals.map((proposal) => {
                    const rating = averageRating(proposal.provider.reviews);
                    const acceptable = data ? canAcceptProposal(proposal.status, data.status) : false;
                    return (
                      <View className="mt-4" key={proposal.id}>
                        <Card
                          onPress={
                            acceptable
                              ? () => router.push({ pathname: String(routeFor("C43")), params: { requestId, proposalId: proposal.id } })
                              : undefined
                          }
                        >
                          <View className="flex-row items-start justify-between">
                            <Text className="flex-1 text-[17px] font-bold text-ink">
                              {proposal.provider.displayName}
                              {proposal.provider.isVerified ? " · Verificado" : ""}
                            </Text>
                            <Text className="ml-2 text-[12px] font-semibold text-muted">{proposalStatusLabel(proposal.status)}</Text>
                          </View>
                          <Text className="mt-2 text-[13px] text-muted">
                            {rating === null ? "Ainda sem avaliações" : `★ ${rating.toLocaleString("pt-AO")}`} ·{" "}
                            {proposalScheduleLabel(proposal)}
                          </Text>
                          <Text className="mt-2 text-[18px] font-bold text-primary">
                            {Number(proposal.priceKz).toLocaleString("pt-AO")} Kz
                          </Text>
                          {proposal.message ? <Text className="mt-2 text-[13px] text-muted">{proposal.message}</Text> : null}
                          <Text className="mt-2 text-[12px] text-muted">Válida até {proposalValidityLabel(proposal.validUntil)}</Text>
                          {!acceptable ? (
                            <Text className="mt-2 text-[12px] font-medium text-muted">
                              {proposal.status === "pending" ? "Pedido concluído" : "Esta proposta já não pode ser aceite"}
                            </Text>
                          ) : null}
                        </Card>
                      </View>
                    );
                  })}

                  {data ? <ShareButton kind="request" targetId={data.id} title={data.title} canManage className="mt-4" /> : null}
                </>
              )}
            </>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
