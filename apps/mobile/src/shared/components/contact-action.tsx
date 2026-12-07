import { Pressable, Text, View, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type ContactActionProps = {
    label: string;
    icon: React.ComponentProps<typeof Ionicons>["name"];
    onPress: () => void;
    primary?: boolean;
};

function ContactAction({ label, icon, onPress, primary }: ContactActionProps) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            className={`flex-1 items-center justify-center gap-1.5 rounded-2xl py-3.5 active:opacity-80 ${primary ? "bg-[#2F5D4A]" : "bg-[#E8F1EA]"
                }`}
        >
            <Ionicons name={icon} size={22} color={primary ? "#FFFFFF" : "#2F5D4A"} />
            <Text
                className={`text-[13px] font-semibold ${primary ? "text-white" : "text-[#2F5D4A]"
                    }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}