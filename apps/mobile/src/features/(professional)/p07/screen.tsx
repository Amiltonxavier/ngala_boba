import { router, useLocalSearchParams } from "expo-router";
import { AppBar, DesignScreen, Page } from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";
import { ServiceEditor } from "./ServiceEditor";

export default function ProfessionalEditarServico() {
  const params = useLocalSearchParams<{ serviceId?: string }>();
  const serviceId = typeof params.serviceId === "string" ? params.serviceId : null;

  return (
    <DesignScreen>
      <AppBar
        title={serviceId ? "Editar serviço" : "Novo serviço"}
        back
        onBack={() => router.push(routeFor("P06"))}
      />
      <Page>
        <ServiceEditor
          serviceId={serviceId}
          onSuccess={() => router.replace(routeFor("P06"))}
          onCancel={() => router.push(routeFor("P06"))}
        />
      </Page>
    </DesignScreen>
  );
}
