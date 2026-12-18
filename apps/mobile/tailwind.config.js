/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        surface: "#FFFFFF",
        tile: { DEFAULT: "#F3F4F2", strong: "#E8EBE7" },
        line: "#E4E7E3",
        muted: "#5F6B67",
        ink: "#16211E",
        night: "#1B2421",
        primary: { DEFAULT: "#255C4D", dark: "#24503F", soft: "#E5EFEA" },
        error: { DEFAULT: "#AF3535", soft: "#FBEAEA" },
        warning: { DEFAULT: "#7A5A00", soft: "#FFF3CD" },
        amber: "#E0A526",
      },
      fontFamily: {
        heading: ["Sora-SemiBold"],
        "heading-bold": ["Sora-Bold"],
        body: ["Manrope-Regular"],
        "body-medium": ["Manrope-Medium"],
        "body-semibold": ["Manrope-SemiBold"],
        "body-bold": ["Manrope-Bold"],
      },
      borderRadius: {
        xl: "12px",
        "2xl": "16px",
        "3xl": "24px",
        sheet: "28px",
      },
    },
  },
  plugins: [],
};