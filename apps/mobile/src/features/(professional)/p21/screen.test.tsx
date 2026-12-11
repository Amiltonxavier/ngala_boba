import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ProfessionalAdicionarAoPortfolio from "./screen";

describe("ProfessionalAdicionarAoPortfolio", () => {
  it("renders", () => {
    const result = render(
      <SafeAreaProvider>
        <ProfessionalAdicionarAoPortfolio />
      </SafeAreaProvider>,
    );
    expect(result).toBeTruthy();
  });
});
