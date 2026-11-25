import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientCompararPropostas() {
  return (
    <DesignScreen>
      <AppBar title="Comparar propostas" back onBack={() => router.push(routeFor("C22"))} />
      <Page>
        <Title>Escolhe com confiança.</Title>
        <Text className="mt-4 text-[15px] text-muted">Tranças ao domicílio · 23 nov · Manhã</Text>

        <View className="mt-4">
          <Card>
            <Text className="text-[17px] font-bold text-ink">Ana Manuel</Text>
            <Text className="mt-2 text-[13px] text-muted">★ 4,9 · Verificada · 09:00</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">23.000 Kz</Text>
          </Card>
        </View>
        <Text className="mt-4 text-[12px] text-muted">Inclui serviço, material, deslocação e taxa.</Text>

        <View className="mt-4">
          <Card>
            <Text className="text-[17px] font-bold text-ink">Estúdio Raiz</Text>
            <Text className="mt-2 text-[13px] text-muted">★ 4,8 · Verificado · 10:00</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">24.000 Kz</Text>
          </Card>
        </View>
        <Text className="mt-4 text-[12px] text-muted">Inclui serviço, material, deslocação e taxa.</Text>

        <Banner className="mt-4">
          A proposta de Ana: serviço 20.000 Kz + deslocação 2.000 Kz + taxa 1.000 Kz.
        </Banner>

        <PrimaryButton
          label="Escolher proposta de Ana"
          className="mt-4"
          onPress={() => router.push(routeFor("C43"))}
        />
        <SecondaryButton
          label="Tirar dúvidas no chat"
          className="mt-4"
          onPress={() => router.push(routeFor("C24"))}
        />
      </Page>
    </DesignScreen>
  );
}
