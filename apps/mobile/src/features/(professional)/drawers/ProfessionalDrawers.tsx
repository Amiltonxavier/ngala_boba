import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useDrawerStore } from "../../../store/drawerStore";
import { Drawer } from "../../../shared/components/Drawer";
import { ServiceEditor } from "../p07/ServiceEditor";
import { Alert } from "react-native";

export function ProfessionalDrawers() {
  const open = useDrawerStore((state) => state.serviceOpen);
  const serviceId = useDrawerStore((state) => state.serviceId);
  const close = useDrawerStore((state) => state.closeService);
  const me = useCurrentUser();

  return (
    <Drawer
      visible={open}
      title={serviceId ? "Editar serviço" : "Novo serviço"}
      onClose={close}
    >
      <ServiceEditor
        serviceId={serviceId}
        providerId={me.data?.providerId ?? null}
        onSuccess={() => {
          close();
          Alert.alert("Serviço guardado", "O teu catálogo foi actualizado.");
        }}
        onCancel={close}
      />
    </Drawer>
  );
}
