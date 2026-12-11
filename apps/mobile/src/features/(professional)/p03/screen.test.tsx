import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ProfessionalVerificarIdentidade from "./screen";

describe("ProfessionalVerificarIdentidade", () => {
  it("renders", () => {
    const result = render(
      <SafeAreaProvider>
        <ProfessionalVerificarIdentidade />
      </SafeAreaProvider>,
    );
    expect(result).toBeTruthy();
  });
});
