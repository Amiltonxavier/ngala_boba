import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ServiceEditor } from "./ServiceEditor";

describe("ServiceEditor", () => {
  it("renders", () => {
    const result = render(
      <SafeAreaProvider>
        <ServiceEditor />
      </SafeAreaProvider>,
    );
    expect(result).toBeTruthy();
  });
});
