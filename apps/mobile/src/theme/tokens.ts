// Tokens v2 — direção visual "limpa e profissional" (EMENDA v2).
import { Sora_600SemiBold, Sora_700Bold } from "@expo-google-fonts/sora";
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from "@expo-google-fonts/manrope";

export const colors = {
  // Neutros
  surface: "#FFFFFF",
  tile: "#F3F4F2",
  tileStrong: "#E8EBE7",
  line: "#E4E7E3",
  muted: "#5F6B67",
  ink: "#16211E",
  night: "#1B2421",
  // Marca
  primary: "#255C4D",
  primaryDark: "#24503F",
  primarySoft: "#E5EFEA",
  // Estados
  error: "#AF3535",
  errorSoft: "#FBEAEA",
  warning: "#7A5A00",
  warningSoft: "#FFF3CD",
  // Exceção única (estrelas de avaliação)
  amber: "#E0A526",
  overlay: "rgba(22,33,30,0.45)",
} as const;

export const type = {
  display: { size: 32, line: 38, font: "heading-bold" },
  title: { size: 24, line: 30, font: "heading" },
  heading: { size: 18, line: 24, font: "heading" },
  subheading: { size: 16, line: 22, font: "body-bold" },
  body: { size: 15, line: 22, font: "body" },
  label: { size: 13, line: 18, font: "body-semibold" },
  caption: { size: 12, line: 16, font: "body-medium" },
  overline: { size: 11, line: 14, font: "body-bold" },
} as const;

export const layout = {
  screenX: 20,
  sectionGap: 24,
  titleGap: 12,
  cardPad: 16,
  gap: 12,
  tabBar: 68,
} as const;

export const radius = { sm: 12, md: 16, lg: 24, xl: 28, pill: 999 } as const;

export const fontAssets = {
  "Sora-SemiBold": Sora_600SemiBold,
  "Sora-Bold": Sora_700Bold,
  "Manrope-Regular": Manrope_400Regular,
  "Manrope-Medium": Manrope_500Medium,
  "Manrope-SemiBold": Manrope_600SemiBold,
  "Manrope-Bold": Manrope_700Bold,
} as const;

export const fontFamilies = {
  heading: "Sora-SemiBold",
  "heading-bold": "Sora-Bold",
  body: "Manrope-Regular",
  "body-medium": "Manrope-Medium",
  "body-semibold": "Manrope-SemiBold",
  "body-bold": "Manrope-Bold",
} as const;

export const fonts = fontFamilies;

export const elevation = {
  float: {
    shadowColor: "#16211E",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
} as const;