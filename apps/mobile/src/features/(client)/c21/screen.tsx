import { router } from "expo-router";
import { AppBar, DesignScreen, Page } from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";
import { RequestComposer } from "../requests/RequestComposer";

export default function ClientReverEPublicar() {
  return (
    <DesignScreen>
      <AppBar title="Rever e publicar" back onBack={() => router.push(routeFor("C20"))} />
      <Page>
        <RequestComposer
          initialStep={3}
          onSuccess={() => router.replace(routeFor("C22"))}
          onCancel={() => router.push(routeFor("C07"))}
        />
      </Page>
    </DesignScreen>
  );
}
