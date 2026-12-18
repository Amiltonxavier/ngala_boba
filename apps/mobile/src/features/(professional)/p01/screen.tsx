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
import { useSessionStore } from "../../../store/sessionStore";

const PROVIDER_INTENT = "provider";

export default function ProfessionalBemVindo() {
  const accessToken = useSessionStore((state) => state.accessToken);
  const user = useSessionStore((state) => state.user);

  const continueOnboarding = () => {
    if (!accessToken || !user) {
      router.push({ pathname: String(routeFor("C04")), params: { next: PROVIDER_INTENT } });
      return;
    }
    if (user.role !== "provider") {
      router.push(routeFor("P02"));
      return;
    }
    router.push(user.providerIsVerified ? routeFor("P06") : routeFor("P04"));
  };

  const signIn = () => {
    if (!accessToken || !user) {
      router.push({ pathname: String(routeFor("C03")), params: { next: PROVIDER_INTENT } });
      return;
    }
    router.push(user.role === "provider" && user.providerIsVerified ? routeFor("P06") : routeFor("P04"));
  };

  return (
    <DesignScreen>
      <Page className="pt-16">
        <Text className="text-[13px] font-body-semibold uppercase tracking-[2px] text-primary">
          Ngala boba · Profissional
        </Text>
        <Title className="mt-4 text-[32px] leading-[42px]">
          O teu talento.{"\n"}Mais perto de quem precisa.
        </Title>
        <Body className="mt-4 text-muted">
          Mostra o teu trabalho, recebe reservas e faz crescer o teu negócio.
        </Body>

        <Text className="mt-8 text-[13px] leading-[22px] text-ink font-body">
          Preços claros. Agenda nas tuas mãos. Pagamentos acompanhados.
        </Text>

        <PrimaryButton
          label="Criar perfil profissional"
          className="mt-10"
          onPress={continueOnboarding}
        />
        <SecondaryButton label="Já tenho perfil" className="mt-3" onPress={signIn} />
      </Page>
    </DesignScreen>
  );
}
