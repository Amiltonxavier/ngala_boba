// Icon set: vector icons from lucide-react-native (24x24, 1.75px stroke).
import {
  Bell,
  Brush,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  Hand,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Plus,
  Scissors,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  User,
  Wallet,
  X,
} from "lucide-react-native";

export const designIcons = {
  // as 17 chaves que já existiam — mesmas chaves
  back: ChevronLeft,
  search: Search,
  home: Home,
  calendar: Calendar,
  chat: MessageCircle,
  user: User,
  heart: Heart,
  bell: Bell,
  check: Check,
  plus: Plus,
  sliders: SlidersHorizontal,
  wallet: Wallet,
  grid: LayoutGrid,
  pin: MapPin,
  shield: ShieldCheck,
  scissors: Scissors,
  star: Star,
  // novas chaves (só alargam o tipo)
  hand: Hand,
  sparkles: Sparkles,
  brush: Brush,
  crown: Crown,
  chevronRight: ChevronRight,
  chevronDown: ChevronDown,
  close: X,
} as const;

export const placeholderImage = require("../../../assets/design/placeholder.png");
export const photoProfessionalImage = require("../../../assets/design/photo-profissional.png");
export const photoHallImage = require("../../../assets/design/photo-hall.png");
export const photoServiceImage = require("../../../assets/design/photo-service.png");

export type DesignIconName = keyof typeof designIcons;
