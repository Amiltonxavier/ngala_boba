import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ClientAvaliarServico from "./screen";
describe("ClientAvaliarServico", () => { it("renders", () => { const r = render(<SafeAreaProvider><ClientAvaliarServico /></SafeAreaProvider>); expect(r).toBeTruthy(); }); });
