import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Body,
  DesignScreen,
  Page,
  PersonRow,
  PrimaryButton,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function BusinessEquipa() {
  return (
    <DesignScreen tabBar={<TabBar active="E04" />}>
      <AppBar title="Equipa" />
      <Page>
        <Title>Talento que se junta.</Title>
        <Body className="mt-3 text-muted">4 profissionais associados</Body>

        <View className="mt-4">
          <PersonRow
            name="Ana Manuel"
            meta="Cabelo · Verificada"
            rating="★ 4,9 (128) · Verificada"
            note="3 reservas hoje"
            onPress={() => router.push(routeFor("E12"))}
          />
          <PersonRow
            name="Marta Silva"
            meta="Gestora · Todas as permissões"
            onPress={() => router.push(routeFor("E12"))}
          />
          <PersonRow
            name="Rosa João"
            meta="Unhas · Verificada"
            onPress={() => router.push(routeFor("E12"))}
          />
          <PersonRow
            name="Paulo Costa"
            meta="Barbearia · Verificado"
            onPress={() => router.push(routeFor("E12"))}
          />
        </View>

        <RowLink
          title="Agenda da equipa"
          subtitle="Reservas e horários de todos"
          onPress={() => router.push(routeFor("E07"))}
        />
        <RowLink
          title="Disponibilidade da equipa"
          subtitle="Horários sem conflitos"
          onPress={() => router.push(routeFor("E12"))}
        />

        <PrimaryButton
          label="Convidar profissional"
          className="mt-2"
          onPress={() => router.push(routeFor("E05"))}
        />

        <Text className="mt-4 text-[12px] leading-[18px] text-muted">
          Cada profissional vê apenas a própria agenda e os dados necessários ao atendimento.
        </Text>
      </Page>
    </DesignScreen>
  );
}
