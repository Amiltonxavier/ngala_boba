import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AdminPedirCorrecao from "./screen";
describe("AdminPedirCorrecao", () => { it("renders", () => { const r = render(<SafeAreaProvider><AdminPedirCorrecao /></SafeAreaProvider>); expect(r).toBeTruthy(); }); });
