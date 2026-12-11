import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AdminAnalisarDenuncia from "./screen";
describe("AdminAnalisarDenuncia", () => { it("renders", () => { const r = render(<SafeAreaProvider><AdminAnalisarDenuncia /></SafeAreaProvider>); expect(r).toBeTruthy(); }); });
