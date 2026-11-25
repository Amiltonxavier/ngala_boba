import { Image, Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Card,
  DesignScreen,
  Page,
  RowLink,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { photoHallImage } from "../../../shared/constants/design/icons";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientEstudioRaiz() {
  return (
    <DesignScreen>
      <AppBar title="Estúdio Raiz" back onBack={() => router.push(routeFor("C10"))} />
      <Page>
        <Image source={photoHallImage} className="h-[220px] w-full rounded-[18px]" resizeMode="cover" />
        <Title className="mt-4">Estúdio Raiz</Title>
        <Text className="mt-4 text-[15px] leading-[21px] text-muted">
          Beleza natural, no coração de Talatona.
        </Text>
        <Text className="mt-4 text-[13px] font-bold text-primary">
          ✓ Estabelecimento verificado · ★ 4,8 (86)
        </Text>

        <View className="mt-4">
          <RowLink
            title="Talatona · Luanda"
            subtitle="Aberto hoje · 08:00–19:00"
            onPress={() => router.push(routeFor("C12"))}
          />
        </View>

        <View className="mt-1">
          <Segmented items={["Serviços", "Equipa", "Sobre"]} active="Serviços" />
        </View>

        <View className="mt-4">
          <Card onPress={() => router.push(routeFor("C14"))}>
            <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
            <Text className="mt-1 text-[13px] text-muted">Ana Manuel · 2 h 30 min</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">18.000 Kz</Text>
          </Card>
        </View>

        <RowLink
          title="Conhece a profissional"
          subtitle="Ana Manuel · Especialista em tranças"
          onPress={() => router.push(routeFor("C11"))}
        />
      </Page>
    </DesignScreen>
  );
}
