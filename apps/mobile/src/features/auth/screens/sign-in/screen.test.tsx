import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ClientSignInScreen from "./screen";
describe("ClientSignInScreen", () => { it("renders", () => { const r = render(<SafeAreaProvider><ClientSignInScreen /></SafeAreaProvider>); expect(r).toBeTruthy(); }); });
