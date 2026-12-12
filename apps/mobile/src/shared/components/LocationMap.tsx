import { Linking, Platform, Pressable, Text, View } from "react-native";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import { locationDescription, toCoordinates, type MapLocation } from "../utils/map";

interface LocationMapProps {
  location: MapLocation | null | undefined;
  title?: string;
  className?: string;
}

const MAP_HEIGHT = 200;

export function LocationMap({ location, title = "Local do serviço", className = "" }: LocationMapProps) {
  const service = toCoordinates(location?.latitude, location?.longitude);
  const description = locationDescription(location);

  if (!service) {
    return (
      <View className={`mt-5 rounded-[20px] bg-surface p-4 ${className}`}>
        <Text className="text-[17px] font-bold text-ink">{title}</Text>
        {description ? <Text className="mt-2 text-[14px] leading-[20px] text-muted">{description}</Text> : null}
        <Text className="mt-2 text-[13px] leading-[19px] text-muted">
          Mapa indisponível sem coordenadas do local. Usa a zona indicada acima.
        </Text>
      </View>
    );
  }

  const openExternalMap = () => {
    const lat = service.latitude.toFixed(5);
    const lon = service.longitude.toFixed(5);
    void Linking.openURL(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`);
  };

  if (Platform.OS === "web") {
    return (
      <View className={`mt-5 ${className}`}>
        <Text className="text-[17px] font-bold text-ink">{title}</Text>
        {description ? <Text className="mt-2 text-[14px] leading-[20px] text-muted">{description}</Text> : null}
        <Pressable accessibilityRole="link" onPress={openExternalMap} className="mt-3 self-start">
          <Text className="text-[14px] font-semibold text-primary">Abrir no mapa</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className={`mt-5 ${className}`}>
      <Text className="text-[17px] font-bold text-ink">{title}</Text>
      <View
        className="mt-3 overflow-hidden rounded-[16px] bg-soft"
        style={{ width: "100%", height: MAP_HEIGHT }}
      >
        <MapView
          provider={PROVIDER_DEFAULT}
          style={{ flex: 1 }}
          initialRegion={{
            latitude: service.latitude,
            longitude: service.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          scrollEnabled={false}
          zoomEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}
        >
          <Marker
            coordinate={{ latitude: service.latitude, longitude: service.longitude }}
            title={title}
          />
        </MapView>
      </View>
      {description ? <Text className="mt-2 text-[14px] leading-[20px] text-muted">{description}</Text> : null}
      <View className="mt-2">
        <Pressable accessibilityRole="link" onPress={openExternalMap} className="self-start">
          <Text className="text-[14px] font-semibold text-primary">Abrir no mapa</Text>
        </Pressable>
      </View>
    </View>
  );
}