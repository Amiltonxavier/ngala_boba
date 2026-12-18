import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { providersApi } from "../../../services";
import { authService } from "../../auth/services/authService";
import { errorMessage } from "../../../shared/utils/errors";
import { Skeleton, SkeletonList } from "../../../shared/components/Skeleton";
import {
  documentTypeLabel,
  latestVerification,
  onboardingStage,
  verificationStatusLabel,
} from "../../../shared/utils/onboarding";

export default function ProfessionalPerfilEmAnalise() {
  const params = useLocalSearchParams<{ providerId?: string }>();
  const profile = useQuery({ queryKey: ["auth", "me"], queryFn: authService.me });
  const providerId = typeof params.providerId === "string" ? params.providerId : profile.data?.providerId ?? null;
  const verifications = useQuery({
    queryKey: ["provider", "verifications", providerId],
    queryFn: () => providersApi.verifications(providerId as string),
    enabled: Boolean(providerId),
  });

  if (profile.isLoading || (providerId && verifications.isLoading)) {
    return (
      <DesignScreen>
        <AppBar title="Perfil em análise" />
        <Page>
          <View className="gap-3">
            <Skeleton height={20} width="60%" />
            <Skeleton height={14} width="40%" />
            <SkeletonList rows={3} />
          </View>
        </Page>
      </DesignScreen>
    );
  }

  const loadError =
    profile.error ??
    verifications.error;
  if (loadError) {
    return (
      <DesignScreen>
        <AppBar title="Perfil em análise" />
        <Page>
          <ErrorMessage
            message={errorMessage(loadError, "Não foi possível consultar o estado do perfil.")}
            onRetry={() => { void profile.refetch(); void verifications.refetch(); }}
          />
        </Page>
      </DesignScreen>
    );
  }

  const stage = onboardingStage(
    Boolean(profile.data?.providerIsVerified),
    Boolean(profile.data?.providerId),
    verifications.data,
  );
  const latest = latestVerification(verifications.data);

  const refresh = () => { void profile.refetch(); void verifications.refetch(); };

  const enterProfessionalArea = async () => {
    await authService.refreshSession();
    router.replace(routeFor("P06"));
  };

  return (
    <DesignScreen>
      <AppBar title="Perfil em análise" />
      <Page>
        {stage === "approved" ? (
          <>
            <Title>Perfil aprovado.</Title>
            <Body className="mt-3 text-muted">
              A tua identidade foi verificada. Já podes receber reservas e responder a pedidos.
            </Body>
            <PrimaryButton label="Entrar na área profissional" className="mt-6" onPress={() => void enterProfessionalArea()} />
          </>
        ) : null}

        {stage === "pending" ? (
          <>
            <Title>Recebemos os teus dados.</Title>
            <Body className="mt-3 text-muted">
              Avisamos-te quando a análise terminar. Ainda não podes aceitar reservas nem responder a pedidos.
            </Body>
            <Banner className="mt-4">
              Estado: {latest ? verificationStatusLabel(latest.status) : "Em análise"}.
            </Banner>
          </>
        ) : null}

        {stage === "rejected" ? (
          <>
            <Title>Precisamos que reenvies o documento.</Title>
            <Body className="mt-3 text-muted">
              A verificação não foi aprovada. Corrige o documento indicado e submete novamente.
            </Body>
            {latest?.rejectionReason ? (
              <Banner tone="warm" className="mt-4">
                Motivo: {latest.rejectionReason}
              </Banner>
            ) : null}
            <PrimaryButton
              label="Reenviar documento"
              className="mt-5"
              onPress={() => router.push(routeFor("P03"))}
            />
          </>
        ) : null}

        {stage === "needs-profile" ? (
          <>
            <Title>Cria o teu perfil profissional.</Title>
            <Body className="mt-3 text-muted">
              Ainda não há um perfil associado a esta conta. Começa pelos dados profissionais.
            </Body>
            <PrimaryButton
              label="Criar perfil profissional"
              className="mt-5"
              onPress={() => router.push(routeFor("P02"))}
            />
          </>
        ) : null}

        {stage === "needs-document" ? (
          <>
            <Title>Falta verificar a tua identidade.</Title>
            <Body className="mt-3 text-muted">
              O perfil está criado. Envia um documento para que a equipa aprove o teu perfil.
            </Body>
            <PrimaryButton
              label="Enviar documento"
              className="mt-5"
              onPress={() => router.push(routeFor("P03"))}
            />
          </>
        ) : null}

        {latest && stage !== "approved" ? (
          <Card className="mt-6">
            <Text className="text-[13px] font-body-semibold uppercase tracking-[1px] text-primary">
              Processo actual
            </Text>
            <View className="mt-3 flex-row items-center justify-between">
              <Text className="text-[15px] text-ink font-body">{documentTypeLabel(latest.documentType)}</Text>
              <Text className="text-[13px] font-body-semibold text-primary">{verificationStatusLabel(latest.status)}</Text>
            </View>
            <Text className="mt-1 text-[12px] text-muted font-body">
              Submetido em {new Date(latest.createdAt).toLocaleDateString("pt-PT")}
            </Text>
          </Card>
        ) : null}

        {stage === "pending" ? (
          <SecondaryButton label="Actualizar estado" className="mt-4" onPress={refresh} />
        ) : null}
      </Page>
    </DesignScreen>
  );
}
