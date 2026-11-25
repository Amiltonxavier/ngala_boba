import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignField,
  DesignScreen,
  Page,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminEstabelecimentos() {
  return (
    <DesignScreen tabBar={<TabBar active="A02" />}>
      <AppBar title="Estabelecimentos" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Espaços da comunidade.</Title>
        <DesignField
          className="mt-4"
          label="Pesquisar estabelecimento"
          placeholder="Nome ou NIF"
        />

        <RowLink
          title="Estúdio Raiz"
          subtitle="Verificado · 4 profissionais · Luanda"
          onPress={() => router.push(routeFor("A06"))}
        />
        <RowLink
          title="Espaço Harmonia"
          subtitle="Documentação em análise"
          onPress={() => router.push(routeFor("A06"))}
        />

        <Banner className="mt-1">
          NIF e documentos: acesso restrito à equipa de análise.
        </Banner>

        <RowLink
          title="Verificações pendentes"
          subtitle="Acompanhar processos de estabelecimentos"
          onPress={() => router.push(routeFor("A06"))}
        />
        <RowLink
          title="Relatórios da plataforma"
          subtitle="Actividade por espaço"
          onPress={() => router.push(routeFor("A11"))}
        />
      </Page>
    </DesignScreen>
  );
}
