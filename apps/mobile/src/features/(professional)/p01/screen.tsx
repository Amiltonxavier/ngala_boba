import { router } from "expo-router";
import { Text } from "react-native";
import {
  Body,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalBemVindo() {
  return (
    <DesignScreen>
      <Page className="pt-16">
        <Text className="text-[13px] font-semibold uppercase tracking-[2px] text-primary">
          Ngala boba · Profissional
        </Text>
        <Title className="mt-4 text-[34px] leading-[42px]">
          O teu talento.{"\n"}Mais perto de quem precisa.
        </Title>
        <Body className="mt-4 text-muted">
          Mostra o teu trabalho, recebe reservas e faz crescer o teu negócio.
        </Body>

        <Text className="mt-8 text-[14px] leading-[22px] text-ink">
          Preços claros. Agenda nas tuas mãos. Pagamentos acompanhados.
        </Text>

        <PrimaryButton
          label="Criar perfil profissional"
          className="mt-10"
          onPress={() => router.push(routeFor("P02"))}
        />
        <SecondaryButton
          label="Já tenho perfil"
          className="mt-3"
          onPress={() => router.push(routeFor("P06"))}
        />
      </Page>
    </DesignScreen>
  );
}
