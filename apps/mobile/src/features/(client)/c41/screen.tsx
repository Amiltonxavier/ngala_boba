import { useEffect, useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { AppBar, DesignScreen, Page, SecondaryButton, Title } from "../../../shared/components/design";
import { Button, ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { authService } from "../../auth/services/authService";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useSessionStore } from "../../../store/sessionStore";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientEditarPerfil() {
  const token = useSessionStore((state) => state.accessToken);
  const profile = useApiQuery(["auth", "me"], authService.me, { enabled: Boolean(token) });
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile.data) return;
    setFullName(profile.data.fullName);
    setPhone(profile.data.phone ?? "");
    setCity(profile.data.city ?? "");
    setNeighborhood(profile.data.neighborhood ?? "");
  }, [profile.data]);

  const save = async () => {
    if (!token) { setError("Inicia sessão para editar o teu perfil."); return; }
    if (fullName.trim().length < 2) { setError("Introduz o teu nome completo."); return; }
    setSaving(true); setError(null);
    try {
      await authService.updateProfile({ fullName: fullName.trim(), ...(phone.trim() ? { phone: phone.trim() } : {}), ...(city.trim() ? { city: city.trim() } : {}), ...(neighborhood.trim() ? { neighborhood: neighborhood.trim() } : {}) });
      setFullName(""); setPhone(""); setCity(""); setNeighborhood("");
      await profile.refetch();
      router.replace(routeFor("C29"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível guardar as alterações.");
    } finally { setSaving(false); }
  };

  return <DesignScreen>
    <AppBar title="Editar perfil" back onBack={() => router.push(routeFor("C29"))} />
    <Page>
      <Title>Os teus dados.</Title>
      {profile.isLoading ? <Text className="mt-4 text-[13px] text-muted">A carregar o perfil…</Text> : null}
      <Text className="mt-4 text-[13px] text-muted">E-mail · {profile.data?.email ?? ""}</Text>
      <FormStack className="mt-5">
        <Input label="Nome completo" value={fullName} onChangeText={(value) => { setFullName(value); setError(null); }} placeholder="O teu nome" autoCapitalize="words" autoComplete="name" />
        <Input label="Telemóvel" value={phone} onChangeText={(value) => { setPhone(value); setError(null); }} placeholder="+244 900 000 000" keyboardType="phone-pad" autoComplete="tel" />
        <Input label="Cidade" value={city} onChangeText={(value) => { setCity(value); setError(null); }} placeholder="Luanda" autoCapitalize="words" />
        <Input label="Bairro ou zona" value={neighborhood} onChangeText={(value) => { setNeighborhood(value); setError(null); }} placeholder="Talatona" autoCapitalize="words" />
        <ErrorMessage message={error ?? (profile.error instanceof Error ? profile.error.message : null)} />
        <Button title="Guardar alterações" onPress={save} loading={saving} disabled={!token || fullName.trim().length < 2} />
      </FormStack>
      <SecondaryButton label="Descartar alterações" className="mt-4" onPress={() => router.replace(routeFor("C29"))} disabled={saving} />
    </Page>
  </DesignScreen>;
}
