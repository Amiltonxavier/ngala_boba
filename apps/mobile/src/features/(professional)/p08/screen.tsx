import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { Image } from "expo-image";
import {
  AppBar,
  Banner,
  Body,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { errorMessage } from "../../../shared/utils/errors";

export default function ProfessionalOMeuPortfolio() {
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const providerId = me.data?.providerId ?? null;
  const portfolio = useQuery({
    queryKey: ["provider", "portfolio", providerId],
    queryFn: () => providersApi.portfolio(providerId as string, { limit: 100 }),
    enabled: Boolean(providerId),
  });
  const remove = useMutation({
    mutationFn: (itemId: string) => providersApi.removePortfolioItem(providerId as string, itemId),
    onSuccess: () => {
      setConfirmingId(null);
      void queryClient.invalidateQueries({ queryKey: ["provider", "portfolio", providerId] });
      void queryClient.invalidateQueries({ queryKey: ["provider", "profile", providerId] });
    },
  });

  return (
    <DesignScreen>
      <AppBar title="O meu portefólio" back onBack={() => router.push(routeFor("P20"))} />
      <Page>
        <Title>Deixa o trabalho falar.</Title>
        <Body className="mt-3 text-muted">Usa apenas imagens tuas e com consentimento.</Body>

        {me.isLoading || portfolio.isLoading ? <View className="mt-6"><SkeletonList rows={3} /></View> : null}

        {!providerId && !me.isLoading ? (
          <ErrorMessage message="Ainda não existe perfil profissional nesta conta." />
        ) : null}

        {portfolio.error ? (
          <ErrorMessage
            message={errorMessage(portfolio.error, "Não foi possível carregar o portefólio.")}
            onRetry={() => void portfolio.refetch()}
          />
        ) : null}

        {remove.error ? (
          <ErrorMessage message={errorMessage(remove.error, "Não foi possível remover a fotografia.")} />
        ) : null}

        {portfolio.data?.items.length === 0 ? (
          <View className="mt-6 rounded-2xl bg-tile p-4">
            <Text className="text-[13px] font-body-semibold text-primary">Ainda não há fotografias.</Text>
            <Text className="mt-1 text-[13px] leading-[18px] text-primary font-body">
              Publica o teu trabalho para ganhares confiança.
            </Text>
          </View>
        ) : null}

        <View className="mt-4 gap-3">
          {portfolio.data?.items.map((item) => (
            <View key={item.id} className="overflow-hidden rounded-2xl bg-surface">
              <Image source={{ uri: item.imageUrl }} style={{ width: "100%", height: 180 }} contentFit="cover" />
              <View className="p-4">
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: String(routeFor("P21")), params: { itemId: item.id } })}
                  className="web:hover:opacity-90 active:opacity-80"
                >
                  <Text className="text-[16px] font-body-semibold text-ink">{item.caption}</Text>
                  <Text className="mt-1 text-[12px] text-primary font-body">Editar legenda</Text>
                </Pressable>
                {confirmingId === item.id ? (
                  <View className="mt-3 rounded-xl bg-tile p-3">
                    <Text className="text-[13px] leading-[18px] text-ink font-body">
                      Remover esta fotografia do portefólio? Não pode ser desfeito.
                    </Text>
                    <View className="mt-2 flex-row gap-2">
                      <Pressable
                        accessibilityRole="button"
                        disabled={remove.isPending}
                        onPress={() => remove.mutate(item.id)}
                        className="rounded-full bg-error px-4 py-2 active:opacity-80"
                      >
                        <Text className="text-[12px] font-body-semibold text-white">
                          {remove.isPending ? "A remover…" : "Confirmar remoção"}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        disabled={remove.isPending}
                        onPress={() => setConfirmingId(null)}
                        className="rounded-full bg-surface px-4 py-2 active:opacity-80"
                      >
                        <Text className="text-[12px] font-body-semibold text-ink">Cancelar</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setConfirmingId(item.id)}
                    className="mt-3 self-start rounded-full bg-tile px-4 py-2 web:hover:bg-primary-soft active:bg-primary-soft"
                  >
                    <Text className="text-[12px] font-body-semibold text-error">Remover fotografia</Text>
                  </Pressable>
                )}
              </View>
            </View>
          ))}
        </View>

        <Banner className="mt-4">As fotografias ficam visíveis apenas no teu perfil profissional.</Banner>

        <PrimaryButton
          label="Adicionar fotografia"
          className="mt-4"
          onPress={() => router.push(routeFor("P21"))}
        />
        <SecondaryButton
          label="Voltar ao perfil"
          className="mt-3"
          onPress={() => router.push(routeFor("P20"))}
        />
        <RowLink
          className="mt-3"
          title="Ver os meus serviços"
          subtitle="Preços e duração"
          onPress={() => router.push(routeFor("P06"))}
        />
      </Page>
    </DesignScreen>
  );
}
