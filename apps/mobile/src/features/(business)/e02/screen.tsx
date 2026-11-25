import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  Card,
  DesignScreen,
  Page,
  RowLink,
  Stat,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function BusinessEstudioRaiz() {
  return (
    <DesignScreen tabBar={<TabBar active="E02" />}>
      <AppBar title="Estúdio Raiz" />
      <Page>
        <Title>Tudo no seu lugar.</Title>
        <Body className="mt-3 text-muted">19 nov · Resumo do estabelecimento</Body>

        <Banner className="mt-4" tone="lime">
          ✓ Estabelecimento verificado · Aberto até 19:00
        </Banner>

        <View className="mt-4 flex-row gap-3">
          <Stat value="8" label="Reservas hoje" />
          <Stat value="4" label="Na equipa" />
        </View>

        <Text className="mb-3 mt-6 text-[13px] font-semibold text-muted">21 nov · 10:00</Text>
        <Card onPress={() => router.push(routeFor("E08"))}>
          <Text className="text-[17px] font-bold text-ink">Tranças · Ana Manuel · Joana</Text>
          <Text className="mt-2 text-[14px] font-semibold text-primary">Confirmada</Text>
        </Card>

        <RowLink
          title="Organizar agenda da equipa"
          subtitle="Horários e reservas do espaço"
          onPress={() => router.push(routeFor("E07"))}
        />
        <RowLink
          title="Ver todos os profissionais"
          subtitle="4 pessoas associadas ao espaço"
          onPress={() => router.push(routeFor("E04"))}
        />
        <RowLink
          title="Pedidos e propostas"
          subtitle="2 oportunidades na tua zona"
          onPress={() => router.push(routeFor("E09"))}
        />

        <View className="mt-2">
          <RowLink
            title="Indicadores e saldo"
            subtitle="Receita, comissões e repasses"
            onPress={() => router.push(routeFor("E11"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
