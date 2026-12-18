jest.mock("lucide-react-native", () =>
  new Proxy(
    {},
    {
      get: (_target, name) =>
        name === "__esModule"
          ? true
          : (props) =>
              require("react").createElement("Icon", {
                ...props,
                testID: props.testID ?? `icon-${String(name)}`,
              }),
    },
  ),
);
