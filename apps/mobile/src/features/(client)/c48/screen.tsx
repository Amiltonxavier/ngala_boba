import { View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Caption,
  Card,
  DesignScreen,
  Page,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

function SkeletonRow() {
  return (
    <Card>
      <View className="flex-row">
        <View className="h-[84px] w-[76px] rounded-[12px] bg-line" />
        <View className="ml-3 flex-1 justify-center gap-3">
          <View className="h-3 w-[180px] rounded-[6px] bg-line" />
          <View className="h-3 w-[142px] rounded-[6px] bg-line" />
          <View className="h-3 w-[100px] rounded-[6px] bg-line" />
        </View>
      </View>
    </Card>
  );
}

export default function ClientCarregarServicos() {
  return (
    <DesignScreen>
      <AppBar title="A carregar serviços" back onBack={() => router.push(routeFor("C07"))} />
      <Page>
        <Title>A encontrar cuidados perto de ti…</Title>
        <View className="mt-4">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </View>
        <Caption>Só um instante. Estamos a actualizar a disponibilidade.</Caption>
      </Page>
    </DesignScreen>
  );
}
