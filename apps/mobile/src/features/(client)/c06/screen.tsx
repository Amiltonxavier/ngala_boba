import { colors } from "../../../theme/tokens";
import { useState } from "react";
import { Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { manualLocationSchema, type ManualLocationInput } from "@ngala/contracts";
import { AppBar, Banner, DesignScreen, Icon, Page, SecondaryButton, Title } from "../../../shared/components/design";
import { Button, ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { routeFor, profileLocationRoute } from "../../../shared/constants/design/routes";
import { authService } from "../../auth/services/authService";
import { useSessionStore } from "../../../store/sessionStore";
import { errorMessage } from "../../../shared/utils/errors";
import { filtersForLocation } from "../../../shared/utils/discovery";
import { useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";

export default function ClientTuaLocalizacao() {
  const params = useLocalSearchParams<{ returnTo?: string }>();
  const queryClient = useQueryClient();
  const isAuthenticated = Boolean(useSessionStore((state) => state.accessToken));
  const savedCity = useLocationStore((state) => state.city);
  const savedNeighborhood = useLocationStore((state) => state.neighborhood);
  const setLocation = useLocationStore((state) => state.setLocation);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const returnTo = params.returnTo === "C29" ? profileLocationRoute : routeFor("C07");

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ManualLocationInput>({
    resolver: zodResolver(manualLocationSchema),
    defaultValues: { city: savedCity, neighborhood: savedNeighborhood },
  });

  const onSubmit = async (values: ManualLocationInput) => {
    setSubmitError(null);
    try {
      const saved = await authService.updateProfile({
        city: values.city.trim(),
        neighborhood: values.neighborhood.trim(),
        locationSource: "manual",
      });
      queryClient.setQueryData(["auth", "me"], saved);
      const currentUser = useSessionStore.getState().user;
      if (currentUser) {
        await useSessionStore.getState().updateUser({
          ...currentUser,
          city: saved.city,
          neighborhood: saved.neighborhood,
        });
      }
      setLocation(values.city.trim(), values.neighborhood.trim(), "manual");
      useDiscoveryStore
        .getState()
        .applyFilters(
          filtersForLocation(
            useDiscoveryStore.getState().filters,
            values.city.trim(),
            values.neighborhood.trim(),
          ),
        );
      router.replace(returnTo);
    } catch (cause) {
      setSubmitError(errorMessage(cause, "Não foi possível guardar a tua localização."));
    }
  };

  return (
    <DesignScreen>
      <AppBar
        title="A tua localização"
        back
        onBack={() => {
          if (params.returnTo === "C29") {
            router.replace(profileLocationRoute);
            return;
          }
          if (router.canGoBack()) {
            router.back();
            return;
          }
          if (isAuthenticated) {
            router.replace(routeFor("C07"));
          } else {
            router.replace(routeFor("C05"));
          }
        }}
      />
      <Page>
        <Icon name="pin" tint={colors.primary} />
        <Title className="mt-4">Quem cuida de ti, perto de ti.</Title>
        <Text className="mt-3 text-[15px] leading-[21px] text-muted font-body">Escolhe a zona onde procuras um serviço.</Text>
        <FormStack className="mt-6">
          <Controller
            control={control}
            name="city"
            render={({ field: { value, onChange } }) => (
              <Input label="Cidade" value={value} onChangeText={onChange} placeholder="Luanda" autoCapitalize="words" error={errors.city?.message} />
            )}
          />
          <Controller
            control={control}
            name="neighborhood"
            render={({ field: { value, onChange } }) => (
              <Input label="Bairro ou zona" value={value} onChangeText={onChange} placeholder="Talatona" autoCapitalize="words" error={errors.neighborhood?.message} />
            )}
          />
          <ErrorMessage message={submitError} />
          <Button title={isSubmitting ? "A guardar…" : "Usar esta localização"} onPress={handleSubmit(onSubmit)} loading={isSubmitting} />
        </FormStack>
        <SecondaryButton label="Agora não" className="mt-4" onPress={() => router.replace(returnTo)} disabled={isSubmitting} />
        <Banner className="mt-4">Não precisamos da tua morada exacta para mostrar os serviços.</Banner>
      </Page>
    </DesignScreen>
  );
}
