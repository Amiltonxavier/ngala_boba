import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ProfessionalTravelConfig from "./screen";

describe("ProfessionalTravelConfig", () => {
  it("renders", () => {
    const result = render(
      <SafeAreaProvider>
        <ProfessionalTravelConfig />
      </SafeAreaProvider>,
    );
    expect(result).toBeTruthy();
  });
});
