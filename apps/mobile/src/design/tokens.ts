// Tokens transcribed from the read-only FigCraft "Foundations & Tokens" board.
export const colors = {
  ink: "#182D29",
  primary: "#255C4D",
  canvas: "#FAF9F6",
  surface: "#FFFFFF",
  muted: "#63716C",
  line: "#E2E6E0",
  soft: "#EAF1EB",
  lime: "#DDEAB0",
  warm: "#F5E5D5",
  error: "#AF3535",
  success: "#246247",
} as const;

export const typeScale = [11, 13, 15, 17, 20, 24, 28] as const;
export const spacing = [4, 8, 16, 24, 32, 48] as const;
export const grid = { width: 390, margin: 24 } as const;
export const radius = { input: 12, button: 14, image: 18, card: 24, screen: 28 } as const;
export const touch = { minimum: 44, button: 54 } as const;

export const fonts = {
  Regular: "DM Sans-Regular",
  Medium: "DM Sans-Medium",
  "Semi Bold": "DM Sans-SemiBold",
  Bold: "DM Sans-Bold",
} as const;

export const fontAssets = {
  "DM Sans-Regular": require("../../assets/fonts/DMSans-Regular.ttf"),
  "DM Sans-Medium": require("../../assets/fonts/DMSans-Medium.ttf"),
  "DM Sans-SemiBold": require("../../assets/fonts/DMSans-SemiBold.ttf"),
  "DM Sans-Bold": require("../../assets/fonts/DMSans-Bold.ttf"),
};
