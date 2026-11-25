import { router } from "expo-router";
import { Text } from "react-native";
import {
  AppBar,
  Body,
  Card,
  DesignScreen,
  Eyebrow,
  Page,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function BusinessAgendaDaEquipa() {
  return (
    <DesignScreen tabBar={<TabBar active="E07" />}>
      <AppBar title="Agenda da equipa" />
      <Page>
        <Title>Uma visão partilhada.</Title>
        <Body className="mt-2 text-muted">21 de novembro · Sábado</Body>

        <Eyebrow className="mt-4">Toda a equipa</Eyebrow>
        <Segmented items={["Toda a equipa", "Ana", "Rosa"]} active="Toda a equipa" />

        <Card className="mt-4" onPress={() => router.push(routeFor("E08"))}>
          <Text className="text-[13px] font-semibold text-muted">10:00 · Ana Manuel</Text>
          <Text className="mt-2 text-[17px] font-bold text-ink">
            Joana · Tranças · 2 h 30 min
          </Text>
          <Text className="mt-2 text-[14px] font-semibold text-primary">Confirmada</Text>
        </Card>

        <Card onPress={() => router.push(routeFor("E08"))}>
          <Text className="text-[13px] font-semibold text-muted">11:00 · Rosa João</Text>
          <Text className="mt-2 text-[17px] font-bold text-ink">Lúcia · Manicure · 1 h</Text>
        </Card>

        <Card>
          <Text className="text-[13px] font-semibold text-muted">14:00 · Disponível</Text>
          <Text className="mt-2 text-[17px] font-bold text-ink">Ana Manuel · 4 h livres</Text>
        </Card>

        <RowLink
          title="Gerir disponibilidade"
          subtitle="Horários e folgas da equipa"
          onPress={() => router.push(routeFor("E12"))}
        />
      </Page>
    </DesignScreen>
  );
}
