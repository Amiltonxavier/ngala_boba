import { router } from "expo-router";
import { AppBar, DesignScreen, Page } from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";
import { RequestComposer } from "../requests/RequestComposer";

export default function ClientPublicarUmPedido() {
  return (
    <DesignScreen>
      <AppBar title="Publicar um pedido" back onBack={() => router.push(routeFor("C07"))} />
      <Page>
        <RequestComposer
          initialStep={1}
          onSuccess={() => router.replace(routeFor("C22"))}
          onCancel={() => router.push(routeFor("C07"))}
        />
      </Page>
    </DesignScreen>
  );
}
