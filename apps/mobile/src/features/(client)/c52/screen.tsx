import { Redirect } from "expo-router";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReservaReagendada() {
  return <Redirect href={routeFor("C25")} />;
}
