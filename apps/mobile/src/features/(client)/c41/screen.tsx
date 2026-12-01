import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { normalizeAngolaPhone } from "@ngala/contracts";
import { AppBar, Avatar, DesignScreen, Page, SecondaryButton, Title } from "../../../shared/components/design";
import { Button, ErrorMessage, FormStack, Input } from "../../../shared/ui";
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
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const normalizedPhone = normalizeAngolaPhone(phone);
  const missingPhone = Boolean(profile.data) && !profile.data?.phone;

  useEffect(() => {
    if (!profile.data) return;
    setFullName(profile.data.fullName);
    setPhone(profile.data.phone ?? "");
    setCity(profile.data.city ?? "");
    setNeighborhood(profile.data.neighborhood ?? "");
  }, [profile.data]);

  const save = async () => {
    if (!token) { setError("Inicia sessão para editar o teu perfil."); return; }
    const name = fullName.trim();
    if (name.length < 2) { setError("Introduz o teu nome completo."); return; }
    if (!normalizedPhone) {
      setPhoneError("Introduz um número angolano válido: +244 9XX XXX XXX.");
      setError(null);
      return;
    }
    setSaving(true); setError(null); setPhoneError(null);
    try {
      const updated = await authService.updateProfile({
        fullName: name,
        phone: normalizedPhone,
        city: city.trim() || null,
        neighborhood: neighborhood.trim() || null,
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
      setError(errorMessage(cause, "Não foi possível guardar as alterações."));
    } finally { setSaving(false); }
  };

  return <DesignScreen>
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
      <Text className="mt-4 text-[13px] text-muted">E-mail · {profile.data?.email ?? sessionUser?.email ?? ""}</Text>
      {missingPhone ? (
        <Text className="mt-3 text-[13px] leading-[18px] text-primary">
          Adiciona o teu telemóvel para continuares a usar a conta.
        </Text>
      ) : null}
      <FormStack className="mt-5">
        <Input label="Nome completo" value={fullName} onChangeText={(value) => { setFullName(value); setError(null); }} placeholder="O teu nome" autoCapitalize="words" autoComplete="name" />
        <Input label="Telemóvel" value={phone} onChangeText={(value) => { setPhone(value); setPhoneError(null); setError(null); }} placeholder="+244 900 000 000" keyboardType="phone-pad" autoComplete="tel" error={phoneError} />
        <Input label="Cidade" value={city} onChangeText={(value) => { setCity(value); setError(null); }} placeholder="Luanda" autoCapitalize="words" />
        <Input label="Bairro ou zona" value={neighborhood} onChangeText={(value) => { setNeighborhood(value); setError(null); }} placeholder="Talatona" autoCapitalize="words" />
        <Text className="text-[12px] leading-[16px] text-muted">O telemóvel é obrigatório. Deixar a cidade ou o bairro vazio remove esse dado do perfil.</Text>
        <ErrorMessage message={error ?? (profile.error ? errorMessage(profile.error, "Não foi possível carregar o perfil.") : null)} onRetry={() => void profile.refetch()} />
        <Button title="Guardar alterações" onPress={save} loading={saving} disabled={!token || fullName.trim().length < 2 || !normalizedPhone} />
      </FormStack>
      <SecondaryButton label="Descartar alterações" className="mt-4" onPress={() => router.replace(routeFor("C29"))} disabled={saving} />
    </Page>
  </DesignScreen>;
}
