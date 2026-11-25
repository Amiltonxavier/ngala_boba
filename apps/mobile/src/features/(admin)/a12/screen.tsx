import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminAnalisarDenuncia() {
  return (
    <DesignScreen>
      <AppBar title="Analisar denúncia" back onBack={() => router.push(routeFor("A09"))} />
      <Page>
        <Title>DN-082</Title>
        <Body className="mt-2 text-muted">Pedido de pagamento fora da aplicação</Body>
        <Body className="mt-1 text-primary">Em análise · Prioridade alta</Body>

        <View className="mt-4">
          <RowLink
            title="Conteúdo sinalizado"
            subtitle="“Podes transferir directamente para mim?”"
            onPress={() => router.push(routeFor("A09"))}
          />
        </View>

        <DesignField
          label="Decisão de moderação"
          value="Enviar advertência e ocultar mensagem"
        />
        <DesignField
          className="mt-3"
          label="Fundamentação interna"
          value="Pedido de pagamento fora da plataforma."
        />

        <Banner className="mt-4">
          A decisão e o motivo serão comunicados às partes. O histórico fica registado.
        </Banner>

        <PrimaryButton
          label="Confirmar decisão"
          className="mt-4"
          onPress={() => router.push(routeFor("A16"))}
        />
      </Page>
    </DesignScreen>
  );
}
