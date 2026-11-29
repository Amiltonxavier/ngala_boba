/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: "#182D29",
        primary: { DEFAULT: "#255C4D", dark: "#246247", light: "#EAF1EB" },
        gold: "#DDEAB0",
        canvas: "#FAF9F6",
        surface: "#FFFFFF",
        muted: "#63716C",
        line: "#E2E6E0",
        soft: "#EAF1EB",
        lime: "#DDEAB0",
        warm: "#F5E5D5",
        success: "#246247",
        danger: "#AF3535",
        // Alias used by inputs, alerts and destructive actions.
        error: "#AF3535",
      },
      fontFamily: {
        sans: ["DM Sans-Regular"],
        medium: ["DM Sans-Medium"],
        semibold: ["DM Sans-SemiBold"],
        bold: ["DM Sans-Bold"],
      },
      borderRadius: {
        card: "24px",
      },
    },
  },
  plugins: [],
};
