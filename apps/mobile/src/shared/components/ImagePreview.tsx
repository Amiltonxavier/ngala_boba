import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";

export type ImagePreviewProps = {
  uri: string;
  height?: number;
  rounded?: boolean;
  uploading?: boolean;
  onReplace?: () => void;
  onRemove?: () => void;
  replaceLabel?: string;
  removeLabel?: string;
};

/**
 * Shared thumbnail preview for an image that has been selected but not yet sent.
 * Shows the image plus optional replace/remove actions so the user can review it
 * before the upload is committed.
 */
export function ImagePreview({
  uri,
  height = 180,
  rounded = false,
  uploading = false,
  onReplace,
  onRemove,
  replaceLabel = "Trocar",
  removeLabel = "Remover",
}: ImagePreviewProps) {
  const radius = rounded ? height / 2 : 12;
  return (
    <View
      className="overflow-hidden border border-line bg-tile"
      style={{ borderRadius: radius }}
    >
      <Image
        source={{ uri }}
        style={{ width: "100%", height }}
        contentFit="cover"
      />
      {uploading ? (
        <View className="absolute inset-0 items-center justify-center bg-black/20">
          <ActivityIndicator />
        </View>
      ) : null}
      {(onReplace || onRemove) && !uploading ? (
        <View className="flex-row items-center justify-end gap-3 px-3 py-2">
          {onReplace ? (
            <Pressable
              accessibilityRole="button"
              onPress={onReplace}
              className="py-1 web:hover:opacity-80 active:opacity-70"
            >
              <Text className="text-[12px] font-body-semibold text-primary">{replaceLabel}</Text>
            </Pressable>
          ) : null}
          {onRemove ? (
            <Pressable
              accessibilityRole="button"
              onPress={onRemove}
              className="py-1 web:hover:opacity-80 active:opacity-70"
            >
              <Text className="text-[12px] font-body-semibold text-error">{removeLabel}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
