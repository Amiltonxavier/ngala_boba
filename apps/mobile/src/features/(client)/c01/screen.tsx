import { Image, Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
} from "../../../shared/components/design";
import { photoServiceImage } from "../../../shared/constants/design/icons";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientBemVindo() {
  return (
    <DesignScreen>
      <AppBar title="Bem-vindo" />
      <Page>
        <View className="gap-[18px]">
          <Text className="text-[34px] font-bold text-primary">ngala boba</Text>
          <Image source={photoServiceImage} className="h-[300px] w-full rounded-[18px]" resizeMode="cover" />
          <Text className="text-[32px] font-bold leading-[45px] text-ink">
            O teu próximo cuidado{"\n"}começa aqui.
          </Text>
          <Text className="text-[16px] leading-[22px] text-muted">
            Encontra profissionais de beleza e bem-estar de confiança, perto de ti.
          </Text>
          <PrimaryButton label="Começar" onPress={() => router.push(routeFor("C02"))} />
          <SecondaryButton label="Já tenho conta" onPress={() => router.push(routeFor("C03"))} />
          <Text className="text-center text-[12px] text-muted">
            Estou aqui. É o que significa Ngala boba.
          </Text>
        </View>
      </Page>
    </DesignScreen>
  );
}
