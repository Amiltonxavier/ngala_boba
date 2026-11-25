import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const rules: [string, string, string][] = [
  ["Comissão", "10%", "Sem alterações"],
  ["Taxa do cliente", "1.000 Kz", "Sem alterações"],
  ["Aplicação", "Novas reservas", "Imediata"],
];

export default function AdminReverRegras() {
  return (
    <DesignScreen>
      <AppBar title="Rever regras" back onBack={() => router.push(routeFor("A10"))} />
      <Page>
        <Title>Antes de publicar.</Title>

        <View className="mt-4 rounded-[16px] bg-surface p-4">
          {rules.map(([label, value, note]) => (
            <View
              key={label}
              className="flex-row items-center justify-between border-b border-line py-3 last:border-b-0"
            >
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-ink">{label}</Text>
                <Text className="mt-1 text-[12px] text-muted">{note}</Text>
              </View>
              <Text className="text-[15px] font-bold text-primary">{value}</Text>
            </View>
          ))}
        </View>

        <Banner className="mt-4">
          Não há alterações aos valores actuais. As reservas confirmadas mantêm os preços e regras
          aceites.
        </Banner>

        <PrimaryButton
          label="Manter regras actuais"
          className="mt-4"
          onPress={() => router.push(routeFor("A10"))}
        />
      </Page>
    </DesignScreen>
  );
}
