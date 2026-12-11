import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AdminCategoriasEServicos from "./screen";
describe("AdminCategoriasEServicos", () => { it("renders", () => { const r = render(<SafeAreaProvider><AdminCategoriasEServicos /></SafeAreaProvider>); expect(r).toBeTruthy(); }); });
