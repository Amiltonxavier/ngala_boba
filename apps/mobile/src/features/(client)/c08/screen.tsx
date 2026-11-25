import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { AppBar, DesignScreen, Page, RowLink, SectionTitle, Segmented, TabBar, Title } from "../../../shared/components/design";
import { Button, FormStack, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { useLocationStore } from "../store/locationStore";

export default function ClientPesquisar() {
  const city = useLocationStore((state) => state.city);
  const neighborhood = useLocationStore((state) => state.neighborhood);
  const [search, setSearch] = useState("");
  const [when, setWhen] = useState("");
  const submit = (value = search) => router.push({ pathname: String(routeFor("C09")), params: { q: value.trim(), city, neighborhood, when } });
  return <DesignScreen tabBar={<TabBar active="C07" />}>
    <AppBar title="Pesquisar" back onBack={() => router.push(routeFor("C07"))} />
    <Page>
      <Title>O que procuras?</Title>
      <FormStack className="mt-6">
        <Input label="Serviço ou profissional" value={search} onChangeText={setSearch} placeholder="Ex.: tranças" autoCapitalize="sentences" returnKeyType="search" onSubmitEditing={() => submit()} />
        <View className="gap-2">
          <Text className="text-[13px] font-medium text-ink">Onde</Text>
          <RowLink title={neighborhood || "Escolher zona"} subtitle={city} onPress={() => router.push(routeFor("C06"))} />
        </View>
        <Input label="Quando" value={when} onChangeText={setWhen} placeholder="Qualquer data" />
        <Button title="Ver resultados" onPress={() => submit()} />
      </FormStack>
      <SectionTitle className="mt-6">Pesquisas populares</SectionTitle>
      <View className="mt-4"><Segmented items={["Tranças", "Manicure", "Massagem"]} active="Tranças" onChange={(value) => { setSearch(value); submit(value); }} /></View>
      <View className="mt-4"><RowLink title="Explorar todas as categorias" subtitle="Beleza, cuidados e bem-estar" onPress={() => router.push(routeFor("C09"))} /></View>
    </Page>
  </DesignScreen>;
}
