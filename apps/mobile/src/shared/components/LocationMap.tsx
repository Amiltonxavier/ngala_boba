import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  externalMapUrl,
  locationDescription,
  mapTiles,
  toCoordinates,
  type MapLocation,
} from "../utils/map";

interface LocationMapProps {
  location: MapLocation | null | undefined;
  title?: string;
  className?: string;
}

/**
 * Static map of the agreed service location. It only displays tiles centred on
 * the coordinates returned by the API; there is no live position, gesture or
 * tracking. Without coordinates — or when the tiles fail — the zone and the
 * external map link remain available.
 */
export function LocationMap({ location, title = "Local do serviço", className = "" }: LocationMapProps) {
  const [tilesFailed, setTilesFailed] = useState(false);
  const coordinates = toCoordinates(location?.latitude, location?.longitude);
  const description = locationDescription(location);

  const openExternalMap = () => {
    if (coordinates) void Linking.openURL(externalMapUrl(coordinates));
  };

  if (!coordinates || tilesFailed) {
    return (
      <View className={`mt-5 rounded-[20px] bg-surface p-4 ${className}`}>
        <Text className="text-[17px] font-bold text-ink">{title}</Text>
        {description ? <Text className="mt-2 text-[14px] leading-[20px] text-muted">{description}</Text> : null}
        <Text className="mt-2 text-[13px] leading-[19px] text-muted">
          {coordinates
            ? "O mapa não está disponível neste dispositivo."
            : "Mapa indisponível sem coordenadas do local. Usa a zona indicada acima."}
        </Text>
        {coordinates ? (
          <Pressable accessibilityRole="link" onPress={openExternalMap} className="mt-3 self-start">
            <Text className="text-[14px] font-semibold text-primary">Abrir no mapa</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View className={`mt-5 ${className}`}>
      <Text className="text-[17px] font-bold text-ink">{title}</Text>
      <View
        className="mt-3 overflow-hidden rounded-[16px] bg-soft"
        style={{ width: MAP_WIDTH, height: MAP_HEIGHT, maxWidth: "100%" }}
      >
        {mapTiles(coordinates).map((tile) => (
          <Image
            key={tile.key}
            source={{ uri: tile.url }}
            style={{ position: "absolute", left: tile.left, top: tile.top, width: 256, height: 256 }}
            contentFit="cover"
            accessible={false}
            onError={() => setTilesFailed(true)}
          />
        ))}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: MAP_WIDTH / 2 - 9,
            top: MAP_HEIGHT / 2 - 18,
            alignItems: "center",
          }}
        >
          <View className="h-[18px] w-[18px] rounded-full border-2 border-white bg-primary" />
          <View className="-mt-[2px] h-[6px] w-[6px] rounded-full bg-primary" />
        </View>
        <Text className="absolute right-2 top-2 rounded bg-white/90 px-1 text-[9px] text-muted">
          © OpenStreetMap · © CARTO
        </Text>
      </View>
      {description ? <Text className="mt-2 text-[14px] leading-[20px] text-muted">{description}</Text> : null}
      <Pressable accessibilityRole="link" onPress={openExternalMap} className="mt-2 self-start">
        <Text className="text-[14px] font-semibold text-primary">Abrir no mapa</Text>
      </Pressable>
    </View>
  );
}
