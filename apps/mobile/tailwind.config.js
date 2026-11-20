/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: "#1F1B18",
        primary: { DEFAULT: "#B8472B", dark: "#8E3520", light: "#F6E7E1" },
        gold: "#E9A23B",
        canvas: "#FBF7F3",
        surface: "#FFFFFF",
        muted: "#6B625A",
        line: "#E7DED6",
        success: "#2E7D5B",
        danger: "#C0392B",
      },
      fontFamily: {
        sans: ["System"],
      },
      borderRadius: {
        card: "20px",
      },
    },
  },
  plugins: [],
};
