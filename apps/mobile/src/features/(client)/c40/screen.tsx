import { Text } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignScreen,
  Icon,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientPagamentoNaoConcluido() {
  return (
    <DesignScreen>
      <AppBar
        title="Pagamento não concluído"
        back
        onBack={() => router.push(routeFor("C17"))}
      />
      <Page>
        <Icon name="shield" tint="#255C4D" />
        <Title className="mt-5">Não foi possível pagar.</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          O pedido não foi autorizado no Multicaixa Express.
        </Text>
        <Text className="mt-5 text-[16px] leading-[22px] text-muted">
          Nenhum valor foi cobrado. Confirma o número associado e tenta novamente.
        </Text>

        <Banner className="mt-5">
          A reserva ainda não está confirmada. O horário será validado novamente antes do
          pagamento.
        </Banner>

        <PrimaryButton
          className="mt-5"
          label="Tentar novamente"
          onPress={() => router.push(routeFor("C17"))}
        />
        <SecondaryButton
          className="mt-5"
          label="Escolher outro horário"
          onPress={() => router.push(routeFor("C15"))}
        />
      </Page>
    </DesignScreen>
  );
}
