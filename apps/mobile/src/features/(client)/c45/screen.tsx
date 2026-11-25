import { Redirect, useLocalSearchParams } from "expo-router";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientPropostaContratada() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  if (!bookingId) return <Redirect href={routeFor("C22")} />;
  return <Redirect href={{ pathname: String(routeFor("C46")), params: { bookingId } }} />;
}
