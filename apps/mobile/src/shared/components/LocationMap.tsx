import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import * as Location from "expo-location";
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  bearingDegrees,
  distanceKmBetween,
  externalMapUrl,
  formatDistanceKm,
  locationDescription,
  mapCenter,
  mapTiles,
  toCoordinates,
  viewportOffset,
  type Coordinates,
  type MapLocation,
} from "../utils/map";
import { getLocationPermission } from "../../core/location/deviceLocation";

interface LocationMapProps {
  location: MapLocation | null | undefined;
  title?: string;
  className?: string;
}

const PERMISSION_MESSAGE =
  "Sem permissão de localização. O mapa mostra o local do serviço e podes abri-lo no mapa externo.";

/**
 * Service-location map. It starts as a static CARTO viewport centred on the
 * agreed zone; "Ver no mapa" enables an in-app live mode that watches the
 * device position (Balanced accuracy, every ~15 m), draws both markers and
 * stops the subscription when the screen is left or the app goes background.
 * The current position is never sent to the API or persisted.
 */
export function LocationMap({ location, title = "Local do serviço", className = "" }: LocationMapProps) {
  const [tilesFailed, setTilesFailed] = useState(false);
  const [live, setLive] = useState(false);
  const [current, setCurrent] = useState<Coordinates | null>(null);
  const [following, setFollowing] = useState(true);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const subscription = useRef<Location.LocationSubscription | null>(null);

  const service = toCoordinates(location?.latitude, location?.longitude);
  const description = locationDescription(location);
  const centre = live ? mapCenter({ following, current, service }) : service;
  const distance = current && service ? distanceKmBetween(current, service) : null;
  const bearing = current && service ? bearingDegrees(current, service) : null;

  const stopWatching = useCallback(() => {
    subscription.current?.remove();
    subscription.current = null;
  }, []);

  const startWatching = useCallback(async () => {
    if (subscription.current) return;
    try {
      let permission = await getLocationPermission();
      if (permission === "prompt") {
        const requested = await Location.requestForegroundPermissionsAsync();
        permission = requested.status === "granted" ? "granted" : "denied";
      }
      if (permission !== "granted") {
        setLocationNotice(PERMISSION_MESSAGE);
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCurrent({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      setLocationNotice(null);
      subscription.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 15 },
        (update) => {
          setCurrent({ latitude: update.coords.latitude, longitude: update.coords.longitude });
        },
      );
    } catch {
      setLocationNotice("Não foi possível obter a tua posição. O mapa mantém o local do serviço.");
    }
  }, []);

  useEffect(() => {
    if (!live) {
      stopWatching();
      return;
    }
    void startWatching();

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void startWatching();
      } else {
        stopWatching();
      }
    });

    return () => {
      appState.remove();
      stopWatching();
    };
  }, [live, startWatching, stopWatching]);

  const openExternalMap = () => {
    if (service) void Linking.openURL(externalMapUrl(service));
  };

  const toggleLive = () => {
    setLive((value) => !value);
    setLocationNotice(null);
  };

  if (!service || tilesFailed || !centre) {
    return (
      <View className={`mt-5 rounded-[20px] bg-surface p-4 ${className}`}>
        <Text className="text-[17px] font-bold text-ink">{title}</Text>
        {description ? <Text className="mt-2 text-[14px] leading-[20px] text-muted">{description}</Text> : null}
        <Text className="mt-2 text-[13px] leading-[19px] text-muted">
          {service
            ? "O mapa não está disponível neste dispositivo."
            : "Mapa indisponível sem coordenadas do local. Usa a zona indicada acima."}
        </Text>
        {service ? (
          <Pressable accessibilityRole="link" onPress={openExternalMap} className="mt-3 self-start">
            <Text className="text-[14px] font-semibold text-primary">Abrir no mapa</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  const serviceOffset = viewportOffset(centre, service);
  const currentOffset = current ? viewportOffset(centre, current) : null;

  return (
    <View className={`mt-5 ${className}`}>
      <Text className="text-[17px] font-bold text-ink">{title}</Text>
      <View
        className="mt-3 overflow-hidden rounded-[16px] bg-soft"
        style={{ width: MAP_WIDTH, height: MAP_HEIGHT, maxWidth: "100%" }}
      >
        {mapTiles(centre).map((tile) => (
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
          style={{ position: "absolute", left: serviceOffset.left - 9, top: serviceOffset.top - 18, alignItems: "center" }}
        >
          <View className="h-[18px] w-[18px] rounded-full border-2 border-white bg-primary" />
          <View className="-mt-[2px] h-[6px] w-[6px] rounded-full bg-primary" />
        </View>
        {currentOffset ? (
          <View
            pointerEvents="none"
            style={{ position: "absolute", left: currentOffset.left - 8, top: currentOffset.top - 8 }}
          >
            <View className="h-[16px] w-[16px] rounded-full border-2 border-white bg-[#1a73e8]" />
          </View>
        ) : null}
        <Text className="absolute right-2 top-2 rounded bg-white/90 px-1 text-[9px] text-muted">
          © OpenStreetMap · © CARTO
        </Text>
      </View>

      {description ? <Text className="mt-2 text-[14px] leading-[20px] text-muted">{description}</Text> : null}
      {live && current && distance !== null ? (
        <Text className="mt-2 text-[13px] text-muted">
          A {formatDistanceKm(distance)} do serviço
          {bearing !== null ? ` · rumo ${Math.round(bearing)}°` : ""}
        </Text>
      ) : null}
      {locationNotice ? (
        <Text className="mt-2 text-[13px] leading-[19px] text-error">{locationNotice}</Text>
      ) : null}

      <View className="mt-2 flex-row flex-wrap items-center gap-4">
        <Pressable accessibilityRole="button" onPress={toggleLive}>
          <Text className="text-[14px] font-semibold text-primary">
            {live ? "Fechar mapa" : "Ver no mapa"}
          </Text>
        </Pressable>
        {live ? (
          <Pressable accessibilityRole="button" onPress={() => setFollowing(true)}>
            <Text className="text-[14px] font-semibold text-primary">
              {following ? "A seguir a tua posição" : "Recentrar"}
            </Text>
          </Pressable>
        ) : null}
        {live ? (
          <Pressable accessibilityRole="button" onPress={() => setFollowing(false)}>
            <Text className="text-[14px] font-semibold text-muted">Ver o serviço</Text>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="link" onPress={openExternalMap}>
          <Text className="text-[14px] font-semibold text-primary">Abrir no mapa</Text>
        </Pressable>
      </View>
    </View>
  );
}
