import { Image, Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { photoServiceImage } from "../../../shared/constants/design/icons";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientPortfolioAvaliacoes() {
  return (
    <DesignScreen>
      <AppBar title="Portefólio e avaliações" back onBack={() => router.push(routeFor("C11"))} />
      <Page>
        <Segmented items={["Portefólio", "Avaliações"]} active="Portefólio" />
        <Image source={photoServiceImage} className="mt-5 h-[240px] w-full rounded-[18px]" resizeMode="cover" />
        <Text className="mt-4 text-[16px] font-bold text-ink">Tranças e cuidados de cabelo natural</Text>
        <Text className="mt-4 text-[20px] font-bold text-primary">★ 4,9 · 128 serviços avaliados</Text>

        <View className="mt-5">
          <Card>
            <View className="flex-row items-center">
              <View className="flex-1 pr-3">
                <Text className="text-[16px] font-semibold text-ink">Atendimento com muito cuidado</Text>
                <Text className="mt-1 text-[13px] leading-[18px] text-muted">
                  “Adorei as tranças. Voltarei!” · Cliente verificada
                </Text>
              </View>
              <Text className="text-[24px] text-muted">›</Text>
            </View>
          </Card>
        </View>

        <Text className="mt-3 text-[13px] text-muted">
          Avaliações publicadas apenas após serviços concluídos.
        </Text>
        <PrimaryButton
          label="Ver serviços de Ana"
          className="mt-4"
          onPress={() => router.push(routeFor("C11"))}
        />
      </Page>
    </DesignScreen>
  );
}
