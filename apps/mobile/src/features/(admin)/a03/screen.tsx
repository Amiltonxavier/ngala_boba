import { router } from "expo-router";
import {
  AppBar,
  DesignField,
  DesignScreen,
  Page,
  PersonRow,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminProfissionais() {
  return (
    <DesignScreen tabBar={<TabBar active="A02" />}>
      <AppBar title="Profissionais" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Talento com confiança.</Title>
        <DesignField
          className="mt-4"
          label="Pesquisar profissional"
          placeholder="Nome ou especialidade"
        />

        <PersonRow
          name="Ana Manuel"
          meta="Verificada · Perfil activo"
          rating="★ 4,9 (128) · Luanda"
          onPress={() => router.push(routeFor("A06"))}
        />
        <RowLink
          title="Carla Domingos"
          subtitle="Identidade em análise · Há 2 h"
          onPress={() => router.push(routeFor("A07"))}
        />
        <RowLink
          title="Ver todas as verificações"
          subtitle="12 processos pendentes"
          onPress={() => router.push(routeFor("A06"))}
        />
        <RowLink
          title="Indicadores de talento"
          subtitle="Perfis activos e novas inscrições"
          onPress={() => router.push(routeFor("A11"))}
        />
      </Page>
    </DesignScreen>
  );
}
