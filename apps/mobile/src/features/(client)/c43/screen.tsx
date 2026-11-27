import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { requestsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

type RequestWithProposals = { title: string; desiredDate: string; proposals: Array<{ id: string; priceKz: number; startTime?: string | null; message?: string | null; provider: { displayName: string } }> };

export default function ClientContratarProposta() {
  const { requestId, proposalId } = useLocalSearchParams<{ requestId?: string; proposalId?: string }>();
  const request = useApiQuery(["request", requestId], () => requestsApi.get(requestId!), { enabled: Boolean(requestId) });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const data = request.data as RequestWithProposals | undefined;
  const proposal = data?.proposals.find((item) => item.id === proposalId);
  const accept = async () => {
    if (!proposalId) { setError("A proposta não foi identificada."); return; }
    setLoading(true); setError(null);
    try {
      const booking = await requestsApi.acceptProposal(proposalId) as { id: string };
      router.replace({ pathname: String(routeFor("C46")), params: { bookingId: booking.id } });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível aceitar a proposta."); }
    finally { setLoading(false); }
  };
  return <DesignScreen>
    <AppBar title="Aceitar proposta" back onBack={() => router.back()} />
    <Page>
      <Title>Confirma a contratação.</Title>
      {request.isLoading ? <ActivityIndicator className="mt-5" /> : null}
      <ErrorMessage message={request.error instanceof Error ? request.error.message : null} />
      {proposal ? <>
        <Text className="mt-3 text-[15px] text-muted">{data?.title} · {data?.desiredDate}</Text>
        <View className="mt-5"><Card>
          <Text className="text-[17px] font-bold text-ink">{proposal.provider.displayName}</Text>
          <Text className="mt-2 text-[13px] text-muted">No estabelecimento · {proposal.startTime ?? "Horário a confirmar"}</Text>
          <Text className="mt-3 text-[18px] font-bold text-primary">{Number(proposal.priceKz).toLocaleString("pt-AO")} Kz</Text>
          {proposal.message ? <Text className="mt-2 text-[13px] text-muted">{proposal.message}</Text> : null}
        </Card></View>
        <Banner className="mt-4">Aceitar cria uma reserva. Nenhum pagamento é processado na aplicação; o acerto é directo entre as partes.</Banner>
      </> : !request.isLoading ? <Banner className="mt-4">Não encontrámos esta proposta. Volta à lista e selecciona uma proposta activa.</Banner> : null}
      <ErrorMessage message={error} />
      <PrimaryButton label={loading ? "A contratar…" : "Aceitar e criar reserva"} className="mt-5" disabled={loading || !proposal} onPress={accept} />
    </Page>
  </DesignScreen>;
}
