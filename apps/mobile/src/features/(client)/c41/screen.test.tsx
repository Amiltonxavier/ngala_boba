import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ClientEditarPerfil from "./screen";
describe("ClientEditarPerfil", () => { it("renders", () => { const r = render(<SafeAreaProvider><ClientEditarPerfil /></SafeAreaProvider>); expect(r).toBeTruthy(); }); });
