import { router } from "expo-router";
import { AppBar, DesignScreen, Page } from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";
import { RequestComposer } from "../requests/RequestComposer";

export default function ClientPreferenciasDoPedido() {
  return (
    <DesignScreen>
      <AppBar title="Preferências do pedido" back onBack={() => router.push(routeFor("C19"))} />
      <Page>
        <RequestComposer
          initialStep={2}
          onSuccess={() => router.replace(routeFor("C22"))}
          onCancel={() => router.push(routeFor("C07"))}
        />
      </Page>
    </DesignScreen>
  );
}
