import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Body,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function BusinessRegistarEstabelecimento() {
  return (
    <DesignScreen>
      <AppBar title="Registar estabelecimento" back />
      <Page>
        <Title>{"O teu espaço,\nmais próximo."}</Title>
        <Body className="mt-3 text-muted">
          Cria o perfil do estabelecimento e junta a equipa que já trabalha contigo.
        </Body>

        <DesignField className="mt-5" label="Nome do estabelecimento" value="Estúdio Raiz" />
        <DesignField className="mt-3" label="NIF" value="5001234567" />
        <DesignField className="mt-3" label="Zona e morada pública" value="Talatona, Luanda" />
        <DesignField className="mt-3" label="Responsável" value="Marta Silva" />

        <View className="mt-4">
          <RowLink
            title="Documentação do negócio"
            subtitle="Comprovativo_NIF.pdf · Carregado"
            onPress={() => undefined}
          />
        </View>

        <PrimaryButton
          label="Enviar estabelecimento para análise"
          className="mt-4"
          onPress={() => router.push(routeFor("E03"))}
        />
      </Page>
    </DesignScreen>
  );
}
