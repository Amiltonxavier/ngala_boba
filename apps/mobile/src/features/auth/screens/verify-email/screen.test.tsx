import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import VerifyEmailScreen from "./screen";
describe("VerifyEmailScreen", () => { it("renders", () => { const r = render(<SafeAreaProvider><VerifyEmailScreen /></SafeAreaProvider>); expect(r).toBeTruthy(); }); });
