import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ClientTuaLocalizacao from "./screen";
describe("ClientTuaLocalizacao", () => { it("renders", () => { const r = render(<SafeAreaProvider><ClientTuaLocalizacao /></SafeAreaProvider>); expect(r).toBeTruthy(); }); });
