import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientFiltros() {
  return (
    <DesignScreen>
      <AppBar title="Filtros" back onBack={() => router.push(routeFor("C10"))} />
      <Page>
        <Title>Encontra o teu ideal.</Title>

        <DesignField className="mt-5" label="Zona" value="Talatona, Luanda" />
        <DesignField className="mt-5" label="Preço máximo" value="25.000 Kz" />

        <Text className="mt-5 text-[17px] font-bold text-ink">Tipo de atendimento</Text>
        <View className="mt-5">
          <Segmented items={["Todos", "Salão", "Domicílio"]} active="Todos" />
        </View>

        <Text className="mt-5 text-[17px] font-bold text-ink">Avaliação mínima</Text>
        <View className="mt-5">
          <Segmented items={["Todas", "4+ estrelas"]} active="Todas" />
        </View>

        <Banner className="mt-5">✓ Apenas profissionais verificados</Banner>

        <DesignField className="mt-5" label="Ordenar por" value="Mais relevantes" />

        <PrimaryButton
          className="mt-5"
          label="Mostrar 12 resultados"
          onPress={() => router.push(routeFor("C10"))}
        />
        <SecondaryButton
          className="mt-5"
          label="Limpar filtros"
          onPress={() => router.push(routeFor("C08"))}
        />
      </Page>
    </DesignScreen>
  );
}
