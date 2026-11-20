/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1F1B18",
        primary: "#B8472B",
        gold: "#E9A23B",
        canvas: "#FBF7F3",
        line: "#E7DED6",
      },
    },
  },
  plugins: [],
};
