import { useState } from "react";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { AppBar, Banner, Card, DesignScreen, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { ApiError } from "../../../shared/utils/envelope";
import { errorMessage } from "../../../shared/utils/errors";
import { canAcceptProposal, proposalScheduleLabel, proposalStatusLabel, proposalValidityLabel } from "../../../shared/utils/proposals";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";

export default function ClientContratarProposta() {
  const { requestId, proposalId } = useLocalSearchParams<{ requestId?: string; proposalId?: string }>();
  const queryClient = useQueryClient();
  const request = useApiQuery(["request", requestId], () => requestsApi.get(requestId!), { enabled: Boolean(requestId) });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const data = request.data;
  const proposal = data?.proposals.find((item) => item.id === proposalId);
  const acceptable = Boolean(proposal && data && canAcceptProposal(proposal.status, data.status));

  const accept = async () => {
    if (!proposalId || !proposal) { setError("A proposta não foi identificada."); return; }
    if (!acceptable) { setError("Esta proposta já não está disponível. Volta à lista para escolher outra."); return; }
    setLoading(true);
    setError(null);
    try {
      const booking = await requestsApi.acceptProposal(proposalId);
      await queryClient.invalidateQueries({ queryKey: ["requests"] });
      await queryClient.invalidateQueries({ queryKey: ["request", requestId] });
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      router.replace({ pathname: String(routeFor("C46")), params: { bookingId: booking.id } });
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "PROPOSAL_EXPIRED") {
        setError("Esta proposta expirou. Pede uma nova proposta ao profissional.");
      } else if (cause instanceof ApiError && cause.code === "PROPOSAL_CLOSED") {
        setError("Esta proposta já não está disponível. Volta à lista para escolher outra.");
      } else if (
        cause instanceof ApiError &&
        ["BOOKING_SLOT_UNAVAILABLE", "BOOKING_OUTSIDE_SCHEDULE", "BOOKING_DAY_OFF", "BOOKING_TIME_BLOCKED", "BOOKING_OUTSIDE_SERVICE_AREA", "BOOKING_TIME_IN_PAST"].includes(cause.code)
      ) {
        setError("O horário proposto deixou de estar disponível ou já passou. Pede uma nova proposta ao profissional.");
      } else {
        setError(errorMessage(cause, "Não foi possível aceitar a proposta."));
      }
      await queryClient.invalidateQueries({ queryKey: ["request", requestId] });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Aceitar proposta" back onBack={() => router.back()} />
      <Page>
        <Title>Confirma a contratação.</Title>
        {request.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
        <ErrorMessage
          message={request.error ? errorMessage(request.error, "Não foi possível carregar a proposta.") : null}
          onRetry={() => void request.refetch()}
        />
        {proposal && data ? (
          <>
            <Text className="mt-3 text-[15px] text-muted font-body">{data.title} · {data.desiredDate}</Text>
            <View className="mt-5">
              <Card>
                <View className="flex-row items-start justify-between">
                  <Text className="flex-1 text-[16px] font-body-bold text-ink">{proposal.provider.displayName}</Text>
                  <Text className="ml-2 text-[12px] font-body-semibold text-muted">{proposalStatusLabel(proposal.status)}</Text>
                </View>
                <Text className="mt-2 text-[13px] text-muted font-body">No estabelecimento · {proposalScheduleLabel(proposal)}</Text>
                <Text className="mt-3 text-[18px] font-heading text-primary">{Number(proposal.priceKz).toLocaleString("pt-AO")} Kz</Text>
                {proposal.message ? <Text className="mt-2 text-[13px] text-muted font-body">{proposal.message}</Text> : null}
                <Text className="mt-2 text-[12px] text-muted font-body">Válida até {proposalValidityLabel(proposal.validUntil)}</Text>
              </Card>
            </View>
            {!acceptable ? (
              <Banner className="mt-4">Esta proposta já não pode ser aceite. Volta à lista e escolhe uma proposta pendente de um pedido em aberto.</Banner>
            ) : (
              <Banner className="mt-4">
                Aceitar cria uma reserva confirmada. Nenhum pagamento é processado nesta aplicação; o acerto é feito directamente entre as partes.
              </Banner>
            )}
          </>
        ) : !request.isLoading ? (
          <Banner className="mt-4">Não encontrámos esta proposta. Volta à lista e selecciona uma proposta activa.</Banner>
        ) : null}
        <ErrorMessage message={error} />
        <PrimaryButton
          label={loading ? "A contratar…" : "Aceitar e criar reserva"}
          className="mt-5"
          disabled={loading || !acceptable}
          onPress={accept}
        />
      </Page>
    </DesignScreen>
  );
}
