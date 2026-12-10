import { useDrawerStore } from "../../../store/drawerStore";
import { Drawer } from "../../../shared/components/Drawer";
import { RequestComposer } from "../requests/RequestComposer";
import { useRequestDraftStore } from "../requests/store/requestDraftStore";
import { router } from "expo-router";
import { routeFor } from "../../../shared/constants/design/routes";

export function ClientDrawers() {
  const open = useDrawerStore((state) => state.requestOpen);
  const close = useDrawerStore((state) => state.closeRequest);
  const reset = useRequestDraftStore((state) => state.reset);

  return (
    <Drawer
      visible={open}
      title="Publicar um pedido"
      onClose={() => {
        reset();
        close();
      }}
    >
      <RequestComposer
        initialStep={1}
        onSuccess={() => {
          reset();
          close();
          router.replace(routeFor("C22"));
        }}
        onCancel={() => {
          reset();
          close();
        }}
      />
    </Drawer>
  );
}
