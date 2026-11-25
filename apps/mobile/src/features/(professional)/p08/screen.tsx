import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalOMeuPortfolio() {
  return (
    <DesignScreen>
      <AppBar title="O meu portefólio" back onBack={() => router.push(routeFor("P20"))} />
      <Page>
        <Title>Deixa o trabalho falar.</Title>
        <Body className="mt-3 text-muted">Usa apenas imagens tuas e com consentimento.</Body>

        <View className="mt-4">
          <Card onPress={() => router.push(routeFor("P20"))}>
            <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
            <Text className="mt-2 text-[13px] text-muted">Publicado · Cabelo natural</Text>
          </Card>
        </View>

        <Banner>As fotografias ficam visíveis apenas no teu perfil profissional.</Banner>

        <PrimaryButton
          label="Adicionar fotografia"
          className="mt-4"
          onPress={() => router.push(routeFor("P21"))}
        />
        <SecondaryButton
          label="Voltar ao perfil"
          className="mt-3"
          onPress={() => router.push(routeFor("P20"))}
        />
        <RowLink
          className="mt-3"
          title="Ver os meus serviços"
          subtitle="Preços e duração"
          onPress={() => router.push(routeFor("P06"))}
        />
      </Page>
    </DesignScreen>
  );
}
