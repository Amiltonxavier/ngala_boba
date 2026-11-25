import { router } from "expo-router";
import { Text } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalDetalhesDoPedido() {
  return (
    <DesignScreen>
      <AppBar title="Detalhes do pedido" back onBack={() => router.push(routeFor("P10"))} />
      <Page>
        <Title>Tranças ao domicílio</Title>
        <Body className="mt-2 text-muted">Pedido de Joana · Publicado há 20 min</Body>

        <Card className="mt-4">
          <Text className="text-[15px] font-semibold text-ink">Talatona, Luanda · Ao domicílio</Text>
          <Text className="mt-2 text-[15px] text-muted">Até 25.000 Kz</Text>
        </Card>

        <Card>
          <Text className="text-[15px] leading-[22px] text-ink">
            “Procuro tranças médias com material incluído.”
          </Text>
        </Card>

        <Banner>
          Morada protegida. Recebes a localização exacta apenas se a tua proposta for contratada.
        </Banner>

        <PrimaryButton
          label="Enviar uma proposta"
          className="mt-4"
          onPress={() => router.push(routeFor("P12"))}
        />
        <SecondaryButton
          label="Voltar aos pedidos"
          className="mt-3"
          onPress={() => router.push(routeFor("P10"))}
        />
      </Page>
    </DesignScreen>
  );
}
