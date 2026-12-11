import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ClientCancelarReserva from "./screen";
describe("ClientCancelarReserva", () => { it("renders", () => { const r = render(<SafeAreaProvider><ClientCancelarReserva /></SafeAreaProvider>); expect(r).toBeTruthy(); }); });
