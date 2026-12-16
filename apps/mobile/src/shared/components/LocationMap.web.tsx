import { Linking, Pressable, Text, View } from "react-native";
import { locationDescription, toCoordinates, type MapLocation } from "../utils/map";

interface LocationMapProps {
  location: MapLocation | null | undefined;
  title?: string;
  className?: string;
}

export function LocationMap({ location, title = "Local do serviço", className = "" }: LocationMapProps) {
  const service = toCoordinates(location?.latitude, location?.longitude);
  const description = locationDescription(location);

  const openExternalMap = () => {
    if (!service) return;
    const lat = service.latitude.toFixed(5);
    const lon = service.longitude.toFixed(5);
    void Linking.openURL(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`);
  };

  return (
    <View className={`mt-5 ${className}`}>
      <Text className="text-[17px] font-bold text-ink">{title}</Text>
      {description ? <Text className="mt-2 text-[14px] leading-[20px] text-muted">{description}</Text> : null}
      {service ? (
        <Pressable accessibilityRole="link" onPress={openExternalMap} className="mt-3 self-start">
          <Text className="text-[14px] font-semibold text-primary">Abrir no mapa</Text>
        </Pressable>
      ) : (
        <Text className="mt-2 text-[13px] leading-[19px] text-muted">
          Mapa indisponível sem coordenadas do local. Usa a zona indicada acima.
        </Text>
      )}
      <Text className="mt-2 text-[11px] text-muted">© OpenStreetMap · © CARTO</Text>
    </View>
  );
}