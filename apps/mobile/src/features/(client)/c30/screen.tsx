import { Redirect } from "expo-router";
import { profileLocationRoute } from "../../../shared/constants/design/routes";

/**
 * Rota legada: "Definições" deixou de existir no menu do cliente (T69). Quem
 * chegar a `C30` por um link antigo vai para a Localização do Perfil.
 */
export default function ClientDefinicoes() {
  return <Redirect href={profileLocationRoute} />;
}
