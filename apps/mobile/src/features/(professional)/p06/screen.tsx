import { colors } from "../../../theme/tokens";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, Switch, Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { Image } from "expo-image";
import { AppBar, Body, DesignScreen, Icon, IconCircleButton, Page, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { catalogApi, providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { errorMessage } from "../../../shared/utils/errors";
import { serviceModeLabel } from "../../../shared/utils/serviceMode";
import { durationLabel, formatKz } from "../../../shared/utils/services";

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
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => catalogApi.updateService(id, { isActive }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["provider", "services", providerId] });
      void queryClient.invalidateQueries({ queryKey: ["services"] });
      void queryClient.invalidateQueries({ queryKey: ["provider", "profile", providerId] });
    },
  });

  const toggleService = (id: string, isActive: boolean) => {
    toggle.mutate({ id, isActive });
  };

  const activeCount = (services.data ?? []).filter((service) => service.isActive !== false).length;

  return (
    <DesignScreen>
      <AppBar title="Os meus serviços" />
      <Page>

        {me.isLoading || services.isLoading ? <View className="mt-6"><SkeletonList rows={3} /></View> : null}

        {!providerId && !me.isLoading ? <ErrorMessage message="Ainda não existe perfil profissional nesta conta." /> : null}

        {services.error ? (
          <ErrorMessage message={errorMessage(services.error, "Não foi possível carregar os serviços.")} onRetry={() => void services.refetch()} />
        ) : null}

        {toggle.error ? <ErrorMessage message={errorMessage(toggle.error, "Não foi possível alterar o estado do serviço.")} /> : null}

        {services.data?.length === 0 ? (
          <View className="mt-6 rounded-2xl bg-tile p-4">
            <Text className="text-[13px] font-body-semibold text-primary">Ainda não tens serviços.</Text>
            <Text className="mt-1 text-[13px] leading-[18px] text-primary font-body">Cria o primeiro para apareceres no catálogo.</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push(routeFor("P07"))} className="mt-3 self-start rounded-xl bg-primary px-4 py-2">
              <Text className="text-[13px] font-body-semibold text-surface">Criar o primeiro serviço</Text>
            </Pressable>
          </View>
        ) : null}

        <View className="mt-4 gap-3">
          {services.data?.map((service) => {
            const busy = toggle.isPending && toggle.variables?.id === service.id;
            const active = service.isActive !== false;
            return (
              <View key={service.id} className="rounded-2xl bg-surface p-3">
                <View className="flex-row gap-3">
                  {service.photos?.[0] ? (
                    <Image source={{ uri: service.photos[0] }} className="h-[80px] w-[80px] rounded-xl" resizeMode="cover" />
                  ) : (
                    <View className="h-[80px] w-[80px] items-center justify-center rounded-xl bg-tile">
                      <Icon name="scissors" size={24} tint={colors.muted} />
                    </View>
                  )}
                  <View className="flex-1">
                    <Text className="text-[16px] font-body-bold text-ink">{service.name}</Text>
                    <Text className="mt-1 text-[16px] font-body-bold text-primary">{formatKz(service.priceKz)}</Text>
                    <Text className="mt-1 text-[13px] text-muted font-body">
                      {durationLabel(service.durationMinutes)} · {serviceModeLabel(service.serviceMode)}
                    </Text>
                    {(service.addons?.length ?? 0) > 0 ? (
                      <View className="mt-2 self-start rounded-full bg-tile px-2 py-1">
                        <Text className="text-[11px] font-body-semibold text-primary">+ {service.addons.length} extra(s)</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <View className="mt-3 flex-row items-center justify-between border-t border-line pt-3">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Editar ${service.name}`}
                    onPress={() => router.push({ pathname: String(routeFor("P07")), params: { serviceId: service.id } })}
                    className="h-[40px] rounded-xl border-2 border-primary px-4 items-center justify-center"
                  >
                    <Text className="text-[13px] font-body-semibold text-primary">Editar</Text>
                  </Pressable>
                  <View className="flex-row items-center gap-2">
                    <Text className={`text-[13px] font-body-bold ${active ? "text-primary" : "text-muted"}`}>
                      {active ? "Activo" : "Pausado"}
                    </Text>
                    <Switch
                      value={active}
                      disabled={busy}
                      onValueChange={(value) => toggleService(service.id, value)}
                      trackColor={{ false: colors.line, true: colors.primaryDark }}
                    />
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        <View className="mt-3 rounded-2xl bg-surface p-4">
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-tile">
              <Text className="text-[18px] font-body"></Text>
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-body-bold text-ink">Gerir portfólio</Text>
              <Text className="text-[13px] text-muted font-body">Mostra resultados do teu trabalho</Text>
            </View>
            <Icon name="chevronRight" size={20} tint={colors.muted} />
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push(routeFor("P08"))} className="mt-3 h-[40px] items-center justify-center rounded-xl bg-tile">
            <Text className="text-[13px] font-body-semibold text-primary">Abrir portfólio</Text>
          </Pressable>
        </View>
      </Page>
    </DesignScreen>
  );
}
