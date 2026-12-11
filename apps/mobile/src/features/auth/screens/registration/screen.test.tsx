import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import RegistrationScreen from "./screen";

describe("RegistrationScreen", () => {
  it("renders", () => {
    const result = render(
      <SafeAreaProvider>
        <RegistrationScreen />
      </SafeAreaProvider>,
    );
    expect(result).toBeTruthy();
  });
});
