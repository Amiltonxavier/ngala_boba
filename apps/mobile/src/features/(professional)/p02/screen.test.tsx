import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ProfessionalConfigurarPerfil from "./screen";

describe("ProfessionalConfigurarPerfil", () => {
  it("renders", () => {
    const result = render(
      <SafeAreaProvider>
        <ProfessionalConfigurarPerfil />
      </SafeAreaProvider>,
    );
    expect(result).toBeTruthy();
  });
});
