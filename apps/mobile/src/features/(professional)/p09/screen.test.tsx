import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ProfessionalDisponibilidade from "./screen";

describe("ProfessionalDisponibilidade", () => {
  it("renders", () => {
    const result = render(
      <SafeAreaProvider>
        <ProfessionalDisponibilidade />
      </SafeAreaProvider>,
    );
    expect(result).toBeTruthy();
  });
});
