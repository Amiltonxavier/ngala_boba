import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignScreen,
  Eyebrow,
  Page,
  PrimaryButton,
  SectionTitle,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const week = ["S", "T", "Q", "Q", "S", "S", "D"];
const days: (number | null)[] = [
  null, null, null, null, null, null, 1,
  2, 3, 4, 5, 6, 7, 8,
  9, 10, 11, 12, 13, 14, 15,
  16, 17, 18, 19, 20, 21, 22,
  23, 24, 25, 26, 27, 28, 29,
  30, null, null, null, null, null, null,
];

export default function ClientDataHorario() {
  return (
    <DesignScreen>
      <AppBar title="Data e horário" back onBack={() => router.push(routeFor("C14"))} />
      <Page>
        <Eyebrow>RESERVA · PASSO 1 DE 3</Eyebrow>
        <Title className="mt-4">Quando te dá jeito?</Title>
        <Text className="mt-3 text-[15px] text-muted">Tranças box braids · 2 h 30 min</Text>
        <SectionTitle className="mt-4">Novembro de 2026</SectionTitle>

        <View className="mt-4 rounded-[16px] bg-surface p-4">
          <View className="flex-row">
            {week.map((day, index) => (
              <Text key={`w${index}`} className="flex-1 text-center text-[12px] font-bold text-muted">
                {day}
              </Text>
            ))}
          </View>
          {Array.from({ length: 6 }, (_, row) => (
            <View key={row} className="mt-2 flex-row">
              {days.slice(row * 7, row * 7 + 7).map((day, index) => (
                <View
                  key={`${row}-${index}`}
                  className={`mx-0.5 h-9 flex-1 items-center justify-center rounded-[10px] ${day === 21 ? "bg-primary" : ""}`}
                >
                  <Text
                    className={`text-[14px] ${day === 21 ? "font-bold text-surface" : "text-ink"}`}
                  >
                    {day ?? ""}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        <Text className="mt-5 text-[17px] font-bold text-ink">Sábado, 21 de novembro</Text>
        <View className="mt-4 flex-row gap-1 rounded-[12px] bg-soft p-1">
          {["09:00", "10:00", "14:00"].map((time) => (
            <View
              key={time}
              className={`flex-1 items-center justify-center rounded-[9px] py-2 ${time === "10:00" ? "bg-surface" : ""}`}
            >
              <Text className={`text-[13px] ${time === "10:00" ? "font-bold text-primary" : "font-medium text-muted"}`}>
                {time}
              </Text>
            </View>
          ))}
        </View>
        <Banner className="mt-4">Selecionado: 10:00–12:30. Hora local de Angola.</Banner>
        <PrimaryButton
          label="Continuar com este horário"
          className="mt-5"
          onPress={() => router.push(routeFor("C16"))}
        />
      </Page>
    </DesignScreen>
  );
}
