import { Image, Text, View } from "react-native";
import { router } from "expo-router";
import {
  DesignScreen,
  Display,
  Page,
  PrimaryButton,
  SecondaryButton,
} from "../../../shared/components/design";
import { photoServiceImage } from "../../../shared/constants/design/icons";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientBemVindo() {
  return (
    <DesignScreen>
      <Page>
        <View className="gap-4">
          <Display className="text-primary">ngala boba</Display>
          <Image source={photoServiceImage} className="h-[300px] w-full rounded-3xl" resizeMode="cover" />
          <Display className="leading-[45px] text-ink">
            O teu próximo cuidado{"\n"}começa aqui.
          </Display>
          <Text className="text-[16px] leading-[22px] text-muted font-body">
            Encontra profissionais de beleza e bem-estar de confiança, perto de ti.
          </Text>
          <PrimaryButton label="Começar" onPress={() => router.push(routeFor("C02"))} />
          <SecondaryButton label="Já tenho conta" onPress={() => router.push(routeFor("C03"))} />
          <Text className="text-center text-[12px] text-muted font-body">
            Estou aqui. É o que significa Ngala boba.
          </Text>
        </View>
      </Page>
    </DesignScreen>
  );
}
