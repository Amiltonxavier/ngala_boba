import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  DesignField,
  DesignScreen,
  Page,
  RowLink,
  SecondaryButton,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const sample: [string, string][] = [
  ["Cliente paga", "23.000 Kz"],
  ["Profissional recebe", "20.000 Kz"],
  ["Receita plataforma", "3.000 Kz"],
];

export default function AdminComissoesETaxas() {
  return (
    <DesignScreen tabBar={<TabBar active="A02" />}>
      <AppBar title="Comissões e taxas" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Regras transparentes.</Title>

        <DesignField className="mt-4" label="Comissão sobre o serviço" value="10%" />
        <DesignField className="mt-3" label="Taxa do cliente por reserva" value="1.000 Kz" />

        <View className="mt-4 rounded-[16px] bg-surface p-4">
          <Text className="text-[13px] font-semibold uppercase tracking-[1px] text-muted">
            Serviço de exemplo
          </Text>
          {sample.map(([label, value]) => (
            <View key={label} className="mt-2 flex-row items-center justify-between">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-bold text-ink">{value}</Text>
            </View>
          ))}
        </View>

        <Banner className="mt-4">
          A deslocação não entra na base da comissão. Reservas existentes mantêm as regras aceites na
          contratação.
        </Banner>

        <SecondaryButton
          label="Rever alterações"
          className="mt-4"
          onPress={() => router.push(routeFor("A15"))}
        />
        <RowLink
          title="Relatórios"
          subtitle="Receita por comissões e taxas"
          onPress={() => router.push(routeFor("A11"))}
        />
        <RowLink
          title="Verificações"
          subtitle="Perfis com regras pendentes"
          onPress={() => router.push(routeFor("A06"))}
        />
      </Page>
    </DesignScreen>
  );
}
