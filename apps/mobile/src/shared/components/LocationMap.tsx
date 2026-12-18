import { Linking, Platform, Pressable, Text, View } from "react-native";
import { useRef } from "react";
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
  const mapRef = useRef<MapView>(null);

  const recenter = () => {
    if (!service || !mapRef.current) return;
    mapRef.current.animateToRegion(
      { latitude: service.latitude, longitude: service.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 },
      300,
    );
  };

  if (!service) {
    return (
      <View className={`mt-5 rounded-3xl bg-surface p-4 ${className}`}>
        <Text className="text-[16px] font-body-bold text-ink">{title}</Text>
        {description ? <Text className="mt-2 text-[13px] leading-[20px] text-muted font-body">{description}</Text> : null}
        <Text className="mt-2 text-[13px] leading-[19px] text-muted font-body">
          Mapa indisponível sem coordenadas do local. Usa a zona indicada acima.
        </Text>
        <Text className="mt-2 text-[11px] text-muted font-body">© OpenStreetMap · © CARTO</Text>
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
        <Text className="text-[16px] font-body-bold text-ink">{title}</Text>
        {description ? <Text className="mt-2 text-[13px] leading-[20px] text-muted font-body">{description}</Text> : null}
        <Pressable accessibilityRole="link" onPress={openExternalMap} className="mt-3 self-start">
          <Text className="text-[13px] font-body-semibold text-primary">Abrir no mapa</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className={`mt-5 ${className}`}>
      <Text className="text-[16px] font-body-bold text-ink">{title}</Text>
      <View
        className="mt-3 overflow-hidden rounded-2xl bg-tile"
        style={{ width: "100%", height: MAP_HEIGHT }}
      >
        <MapView
          ref={mapRef}
          provider={PROVIDER_DEFAULT}
          style={{ flex: 1 }}
          initialRegion={{
            latitude: service.latitude,
            longitude: service.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          scrollEnabled
          zoomEnabled
          pitchEnabled={false}
          rotateEnabled={false}
        >
          <Marker
            coordinate={{ latitude: service.latitude, longitude: service.longitude }}
            title={title}
          />
        </MapView>
      </View>
      {description ? <Text className="mt-2 text-[13px] leading-[20px] text-muted font-body">{description}</Text> : null}
      <View className="mt-2 flex-row items-center gap-3">
        <Pressable accessibilityRole="button" onPress={recenter} className="self-start">
          <Text className="text-[13px] font-body-semibold text-primary">Recentrar</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={openExternalMap} className="self-start">
          <Text className="text-[13px] font-body-semibold text-primary">Abrir no mapa</Text>
        </Pressable>
      </View>
      <View className="mt-1 flex-row items-center gap-2">
        <View className="h-2.5 w-2.5 rounded-full bg-primary" />
        <Text className="text-[11px] text-muted font-body">Local do serviço</Text>
      </View>
      <Text className="mt-1 text-[11px] text-muted font-body">© OpenStreetMap · © CARTO</Text>
    </View>
  );
}