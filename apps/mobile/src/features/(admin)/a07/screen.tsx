import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Image, Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import {
  AppBar,
  Banner,
  Body,
  Caption,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";
import { canReviewVerification, documentTypeLabel, verificationStatusLabel } from "../../../shared/utils/admin";

export default function AdminAnalisarVerificacao() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  const queryClient = useQueryClient();
  const verification = useApiQuery(
    ["admin", "verification", id],
    () => adminApi.verification(id),
    { enabled: Boolean(id) },
  );

  const approveMutation = useMutation({
    mutationFn: () => adminApi.reviewVerification(id, { status: "approved" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      router.replace({
        pathname: routeFor("A13") as string,
        params: {
          status: "approved",
          name: verification.data?.provider.displayName ?? "",
          verificationId: id,
        },
      });
    },
  });

  const correction = () => {
    router.push({
      pathname: routeFor("A14") as string,
      params: { id, name: verification.data?.provider.displayName ?? "" },
    });
  };

  const error = verification.error ?? approveMutation.error;
  const canReview = canReviewVerification(verification.data?.status);

  return (
    <DesignScreen>
      <AppBar title="Analisar verificação" back onBack={() => router.push(routeFor("A06"))} />
      <Page>
        {verification.isLoading ? <View className="mt-4"><SkeletonList rows={3} /></View> : null}

        {error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(error, "Não foi possível carregar a verificação.")}
              onRetry={verification.error ? () => void verification.refetch() : undefined}
            />
          </View>
        ) : null}

        {verification.data ? (
          <>
            <Title>{verification.data.provider.displayName}</Title>
            <Body className="mt-2 text-muted">
              Profissional · {verificationStatusLabel(verification.data.status)}
            </Body>

            <Banner className="mt-4">Acesso restrito · Documentos pessoais protegidos</Banner>

            <View className="mt-4">
              <RowLink
                title={documentTypeLabel(verification.data.documentType)}
                subtitle={
                  verification.data.reviewedAt
                    ? `Documento recebido · decidido a ${new Date(verification.data.reviewedAt).toLocaleDateString("pt-AO", { day: "numeric", month: "short", year: "numeric" })}`
                    : "Documento recebido"
                }
              />
              <RowLink
                title="E-mail"
                subtitle={verification.data.provider.email}
              />
            </View>

            {verification.data.documentUrl ? (
              <Image
                source={{ uri: verification.data.documentUrl }}
                style={{ width: "100%", height: 220, marginTop: 16, borderRadius: 16 }}
                resizeMode="contain"
              />
            ) : null}

            {verification.data.rejectionReason ? (
              <View className="mt-4">
                <Banner>Correcção pedida: {verification.data.rejectionReason}</Banner>
              </View>
            ) : null}

            {canReview ? (
              <>
                <Caption className="mt-3">
                  Confirma a correspondência dos dados e a validade dos documentos antes de decidir.
                </Caption>

                <PrimaryButton
                  label={approveMutation.isPending ? "A aprovar…" : "Aprovar verificação"}
                  className="mt-4"
                  onPress={() => approveMutation.mutate()}
                  disabled={approveMutation.isPending} loading={approveMutation.isPending}
                />
                <SecondaryButton
                  label="Pedir correcção"
                  className="mt-3"
                  onPress={correction}
                />
              </>
            ) : (
              <Banner className="mt-4">
                Este processo já foi decidido e não pode ser aprovado nem rejeitado novamente.
              </Banner>
            )}
          </>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
