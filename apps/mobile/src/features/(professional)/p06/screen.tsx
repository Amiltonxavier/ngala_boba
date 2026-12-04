import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { AppBar, Body, DesignScreen, Page, RowLink, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { catalogApi, providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { errorMessage } from "../../../shared/utils/errors";
import { serviceMetaLine } from "../../../shared/utils/services";

export default function ProfessionalOsMeusServicos() {
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const providerId = me.data?.providerId ?? null;
  const services = useQuery({
    queryKey: ["provider", "services", providerId],
    queryFn: () => providersApi.services(providerId as string),
    enabled: Boolean(providerId),
  });
  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      catalogApi.updateService(id, { isActive }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["provider", "services", providerId] });
      void queryClient.invalidateQueries({ queryKey: ["services"] });
      void queryClient.invalidateQueries({ queryKey: ["provider", "profile", providerId] });
    },
  });

  const toggleService = (id: string, isActive: boolean) => {
    toggle.mutate({ id, isActive });
  };

  return (
    <DesignScreen>
      <AppBar title="Os meus serviços" />
      <Page>
        <Title>O teu catálogo.</Title>
        <Body className="mt-3 text-muted">Define preços e duração sem surpresas.</Body>

        {me.isLoading || services.isLoading ? <ActivityIndicator className="mt-6" /> : null}

        {!providerId && !me.isLoading ? (
          <ErrorMessage message="Ainda não existe perfil profissional nesta conta." />
        ) : null}

        {services.error ? (
          <ErrorMessage
            message={errorMessage(services.error, "Não foi possível carregar os serviços.")}
            onRetry={() => void services.refetch()}
          />
        ) : null}

        {toggle.error ? (
          <ErrorMessage
            message={errorMessage(toggle.error, "Não foi possível alterar o estado do serviço.")}
          />
        ) : null}

        {services.data?.length === 0 ? (
          <View className="mt-6 rounded-[16px] bg-soft p-4">
            <Text className="text-[14px] font-semibold text-primary">Ainda não tens serviços.</Text>
            <Text className="mt-1 text-[13px] leading-[18px] text-primary">
              Cria o primeiro para apareceres no catálogo.
            </Text>
          </View>
        ) : null}

        <View className="mt-4">
          {services.data?.map((service) => {
            const busy = toggle.isPending && toggle.variables?.id === service.id;
            return (
              <View key={service.id} className="mb-2 rounded-[16px] bg-surface p-4">
                <View className="flex-row items-center gap-3">
                  {service.photos[0] ? (
                    <Image
                      source={{ uri: service.photos[0] }}
                      className="h-14 w-14 rounded-[12px]"
                      resizeMode="cover"
                    />
                  ) : null}
                  <View className="flex-1">
                    <Text className="text-[16px] font-semibold text-ink">{service.name}</Text>
                    <Text className="mt-1 text-[13px] text-muted">{serviceMetaLine(service)}</Text>
                  </View>
                </View>
                <View className="mt-3 flex-row gap-2">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Editar ${service.name}`}
                    onPress={() => router.push({ pathname: String(routeFor("P07")), params: { serviceId: service.id } })}
                    className="rounded-full border border-line px-4 py-2 web:hover:border-primary active:bg-soft"
                  >
                    <Text className="text-[12px] font-semibold text-primary">Editar</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={service.isActive === false ? `Reactivar ${service.name}` : `Pausar ${service.name}`}
                    disabled={toggle.isPending}
                    onPress={() => toggleService(service.id, service.isActive === false)}
                    className="rounded-full bg-soft px-4 py-2 web:hover:bg-primary-light active:bg-primary-light"
                  >
                    <Text className="text-[12px] font-semibold text-primary">
                      {busy ? "A guardar…" : service.isActive === false ? "Reactivar" : "Pausar"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>

        <RowLink
          className="mt-3"
          title="Gerir portefólio"
          subtitle="Mostra resultados do teu trabalho"
          onPress={() => router.push(routeFor("P08"))}
        />
      </Page>
    </DesignScreen>
  );
}
