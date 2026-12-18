import { Pressable, Text, View } from "react-native";
import { IconCircleButton } from "./design";

type ContactActionProps = {
  label: string;
  icon: "chat" | "phone";
  onPress: () => void;
  primary?: boolean;
};

export function ContactAction({ label, icon, onPress, primary }: ContactActionProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} className="flex-1 items-center justify-center gap-2 active:opacity-80">
      <IconCircleButton
        icon="chat"
        tone={primary ? "primary" : "neutral"}
        onPress={onPress}
        accessibilityLabel={label}
      />
      <Text className={`text-[13px] font-body-semibold ${primary ? "text-primary" : "text-muted"}`}>{label}</Text>
    </Pressable>
  );
}