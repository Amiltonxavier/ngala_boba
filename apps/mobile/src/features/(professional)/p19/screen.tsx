import { router } from "expo-router";
import { Text } from "react-native";
import {
  AppBar,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalAsMinhasAvaliacoes() {
  return (
    <DesignScreen>
      <AppBar title="As minhas avaliações" back onBack={() => router.push(routeFor("P20"))} />
      <Page>
        <Title>Confiança conquistada.</Title>

        <Card className="mt-4">
          <Text className="text-[28px] text-primary">★★★★★</Text>
          <Text className="mt-3 text-[15px] leading-[22px] text-ink">
            “Muito cuidado com o meu cabelo.”
          </Text>
          <Text className="mt-2 text-[12px] text-muted">Joana · Tranças box braids</Text>
        </Card>

        <Card>
          <Text className="text-[28px] text-primary">★★★★★</Text>
          <Text className="mt-3 text-[15px] leading-[22px] text-ink">
            “Pontual e muito profissional.”
          </Text>
          <Text className="mt-2 text-[12px] text-muted">Marta · Manicure</Text>
        </Card>

        <Body className="mt-2 text-muted">
          Só clientes com serviço concluído podem publicar avaliações.
        </Body>

        <PrimaryButton
          label="Voltar ao perfil"
          className="mt-4"
          onPress={() => router.push(routeFor("P20"))}
        />
      </Page>
    </DesignScreen>
  );
}
