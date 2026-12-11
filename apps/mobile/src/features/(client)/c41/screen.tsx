import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateProfileSchema, type UpdateProfileInput } from "@ngala/contracts";
import { AppBar, Avatar, DesignScreen, Page, SecondaryButton, Title } from "../../../shared/components/design";
import { Button, ErrorMessage, FormStack, Input, PhoneInput } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { authService } from "../../auth/services/authService";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useSessionStore } from "../../../store/sessionStore";
import { routeFor } from "../../../shared/constants/design/routes";
import { useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";
import { filtersForLocation } from "../../../shared/utils/discovery";

export default function ClientEditarPerfil() {
  const token = useSessionStore((state) => state.accessToken);
  const sessionUser = useSessionStore((state) => state.user);
  const queryClient = useQueryClient();
  const profile = useApiQuery(["auth", "me"], authService.me, { enabled: Boolean(token) });

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setError,
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { fullName: "", phone: "", city: null, neighborhood: null, locationSource: "manual" },
  });

  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile.data) return;
    reset({
      fullName: profile.data.fullName ?? "",
      phone: profile.data.phone ?? "",
      city: profile.data.city ?? null,
      neighborhood: profile.data.neighborhood ?? null,
      locationSource: "manual",
    });
  }, [profile.data, reset]);

  const save = async (values: UpdateProfileInput) => {
    if (!token) { setSubmitError("Inicia sessão para editar o teu perfil."); return; }
    setSubmitError(null);
    try {
      const updated = await authService.updateProfile({
        fullName: (values.fullName ?? "").trim() || undefined,
        phone: values.phone ?? undefined,
        city: values.city?.trim() ? values.city.trim() : null,
        neighborhood: values.neighborhood?.trim() ? values.neighborhood.trim() : null,
        locationSource: "manual",
      });
      queryClient.setQueryData(["auth", "me"], updated);
      const currentUser = useSessionStore.getState().user;
      if (currentUser) {
        await useSessionStore.getState().updateUser({
          ...currentUser,
          fullName: updated.fullName,
          city: updated.city,
          neighborhood: updated.neighborhood,
        });
      }
      useLocationStore.getState().hydrate(updated.city, updated.neighborhood);
      useDiscoveryStore
        .getState()
        .applyFilters(
          filtersForLocation(
            useDiscoveryStore.getState().filters,
            updated.city ?? "",
            updated.neighborhood ?? "",
          ),
        );
      router.replace(routeFor("C29"));
    } catch (cause) {
      setSubmitError(errorMessage(cause, "Não foi possível guardar as alterações."));
    }
  };

  const missingPhone = Boolean(profile.data) && !profile.data?.phone;

  return (
    <DesignScreen>
      <AppBar title="Editar perfil" back onBack={() => router.push(routeFor("C29"))} />
      <Page>
        <Title>Os teus dados.</Title>
        {profile.isLoading ? <Text className="mt-4 text-[13px] text-muted">A carregar o perfil…</Text> : null}
        <View className="mt-5 flex-row items-center">
          <Avatar name={profile.data?.fullName ?? sessionUser?.fullName ?? "?"} size={56} uri={profile.data?.avatarUrl ?? null} />
          <Text className="ml-4 flex-1 text-[13px] leading-[18px] text-muted">
            {profile.data?.avatarUrl
              ? "A tua fotografia de perfil está associada a esta conta."
              : "A tua conta ainda não tem fotografia de perfil."}
          </Text>
        </View>
        <Text className="mt-4 text-[13px] leading-[18px] text-muted">E-mail · {profile.data?.email ?? sessionUser?.email ?? ""}</Text>
        {missingPhone ? (
          <Text className="mt-3 text-[13px] leading-[18px] text-primary">
            Adiciona o teu telemóvel para continuares a usar a conta.
          </Text>
        ) : null}
        <FormStack className="mt-5">
          <Controller
            control={control}
            name="fullName"
            render={({ field: { value, onChange } }) => (
              <Input label="Nome completo" value={value ?? ""} onChangeText={onChange} placeholder="O teu nome" autoCapitalize="words" autoComplete="name" error={errors.fullName?.message} />
            )}
          />
          <Controller
            control={control}
            name="phone"
            render={({ field: { value, onChange } }) => (
              <PhoneInput value={value ?? ""} onChangeText={onChange} error={errors.phone?.message} />
            )}
          />
          <Controller
            control={control}
            name="city"
            render={({ field: { value, onChange } }) => (
              <Input label="Cidade" value={value ?? ""} onChangeText={(v) => onChange(v === "" ? null : v)} placeholder="Luanda" autoCapitalize="words" error={errors.city?.message} />
            )}
          />
          <Controller
            control={control}
            name="neighborhood"
            render={({ field: { value, onChange } }) => (
              <Input label="Bairro ou zona" value={value ?? ""} onChangeText={(v) => onChange(v === "" ? null : v)} placeholder="Talatona" autoCapitalize="words" error={errors.neighborhood?.message} />
            )}
          />
          <Text className="text-[12px] leading-[16px] text-muted">O telemóvel é obrigatório. Deixar a cidade ou o bairro vazio remove esse dado do perfil.</Text>
          <ErrorMessage message={submitError ?? (profile.error ? errorMessage(profile.error, "Não foi possível carregar o perfil.") : null)} onRetry={() => void profile.refetch()} />
          <Button title="Guardar alterações" onPress={handleSubmit(save)} loading={isSubmitting} disabled={!token} />
        </FormStack>
        <SecondaryButton label="Descartar alterações" className="mt-4" onPress={() => router.replace(routeFor("C29"))} disabled={isSubmitting} />
      </Page>
    </DesignScreen>
  );
}
