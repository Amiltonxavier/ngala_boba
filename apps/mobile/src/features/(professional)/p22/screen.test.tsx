import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ProfessionalBloquearHorario from "./screen";

describe("ProfessionalBloquearHorario", () => {
  it("renders", () => {
    const result = render(
      <SafeAreaProvider>
        <ProfessionalBloquearHorario />
      </SafeAreaProvider>,
    );
    expect(result).toBeTruthy();
  });
});
