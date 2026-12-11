import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ProfessionalCriarProposta from "./screen";

describe("ProfessionalCriarProposta", () => {
  it("renders", () => {
    const result = render(
      <SafeAreaProvider>
        <ProfessionalCriarProposta />
      </SafeAreaProvider>,
    );
    expect(result).toBeTruthy();
  });
});
