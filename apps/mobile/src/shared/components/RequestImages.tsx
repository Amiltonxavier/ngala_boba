import { ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import type { RequestImage } from "../../services";

/** Horizontal gallery of the optional reference photos attached to a request. */
export function RequestImages({ images, className = "" }: { images: RequestImage[]; className?: string }) {
  if (images.length === 0) return null;
  return (
    <View className={className}>
      <Text className="text-[12px] font-body-bold uppercase tracking-[0.5px] text-muted">
        Imagens de referência
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingTop: 10 }}
      >
        {images.map((image) => (
          <Image
            key={image.id}
            source={{ uri: image.url }}
            style={{ width: 180, height: 180, borderRadius: 16 }}
            contentFit="cover"
          />
        ))}
      </ScrollView>
    </View>
  );
}
