import { router } from "expo-router";
import { Text } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  DesignField,
  DesignScreen,
  GhostButton,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientAvaliarServico() {
  return (
    <DesignScreen>
      <AppBar title="Avaliar serviço" back onBack={() => router.push(routeFor("C32"))} />
      <Page>
        <Title>Como foi o teu cuidado?</Title>
        <Body className="mt-2 text-muted">Manicure clássica · 12 nov 2026</Body>

        <Text className="mt-6 text-center text-[28px] text-primary">★★★★★</Text>
        <Text className="mt-2 text-center text-[15px] font-semibold text-ink">Excelente</Text>

        <DesignField
          className="mt-5"
          label="Conta-nos a tua experiência"
          value="Atendimento pontual e muito cuidadoso."
        />

        <Banner className="mt-4">
          A tua avaliação ajuda outras pessoas a escolher. Só clientes com serviço concluído podem
          avaliar.
        </Banner>

        <PrimaryButton
          label="Publicar avaliação"
          className="mt-4"
          onPress={() => router.push(routeFor("C32"))}
        />
        <GhostButton label="Agora não" onPress={() => router.push(routeFor("C32"))} />
      </Page>
    </DesignScreen>
  );
}
