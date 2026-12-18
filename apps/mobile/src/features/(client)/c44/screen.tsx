import { colors } from "../../../theme/tokens";
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { AppBar, DesignScreen, Page, Title } from '../../../shared/components/design';
import { ErrorMessage } from '../../../shared/ui';
import { LocationMap } from '../../../shared/components/LocationMap';
import { routeFor } from '../../../shared/constants/design/routes';
import { providersApi } from '../../../services';
import { useApiQuery } from '../../../shared/hooks/useApiQuery';
import { getLocationPermission } from '../../../core/location/deviceLocation';
import { distanceKmBetween } from '../../../shared/utils/map';

export default function ClientProviderLocation() {
  const { providerId } = useLocalSearchParams<{ providerId?: string }>();
  const provider = useApiQuery(['providers', providerId], () => providersApi.get(providerId!), { enabled: Boolean(providerId) });
  const locations = useApiQuery(['providers', providerId, 'locations'], () => providersApi.locations(providerId!, { limit: 100 }), { enabled: Boolean(providerId) });
  const [distanceText, setDistanceText] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);

  const location = locations.data?.items?.[0] ?? null;
  const mapLocation = location
    ? { label: location.label, latitude: location.latitude, longitude: location.longitude }
    : provider.data
      ? { label: `${provider.data.neighborhood}, ${provider.data.city}`, city: provider.data.city, neighborhood: provider.data.neighborhood }
      : null;

  const handleCalculateDistance = async () => {
    if (!location?.latitude || !location?.longitude) {
      setDistanceText('Coordenadas do local indisponíveis.');
      return;
    }
    setCalculating(true);
    try {
      let permission = await getLocationPermission();
      if (permission === 'prompt') {
        const requested = await Location.requestForegroundPermissionsAsync();
        permission = requested.status === 'granted' ? 'granted' : 'denied';
      }
      if (permission !== 'granted') {
        setDistanceText('Sem permissão de localização.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const km = distanceKmBetween(
        { latitude: position.coords.latitude, longitude: position.coords.longitude },
        { latitude: Number(location.latitude), longitude: Number(location.longitude) },
      );
      const minutes = Math.max(1, Math.round((km / 30) * 60));
      setDistanceText(`Aproximadamente ${minutes} min (${km.toFixed(1)} km)`);
    } catch {
      setDistanceText('Não foi possível calcular a distância.');
    } finally {
      setCalculating(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top']}>
      <AppBar title='Localização' back onBack={() => router.back()} />
      <DesignScreen>
        <Page>
          <Title>Localização do profissional</Title>
          {provider.isLoading || locations.isLoading ? <View style={{ marginTop: 20 }}><SkeletonList rows={3} /></View> : null}
          <ErrorMessage message={provider.error instanceof Error ? provider.error.message : locations.error instanceof Error ? locations.error.message : null} />
          {mapLocation ? <LocationMap location={mapLocation} title='Local exacto' /> : null}
          <View style={{ marginTop: 16, gap: 8 }}>
            <Pressable
              accessibilityRole='button'
              onPress={() => void handleCalculateDistance()}
              style={{ height: 48, borderRadius: 12, backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: colors.surface,}}>
                {calculating ? 'A calcular…' : 'Calcular distância'}
              </Text>
            </Pressable>
            {distanceText ? <Text style={{ fontSize: 14, color: colors.muted }}>{distanceText}</Text> : null}
          </View>
          {provider.data ? (
            <Pressable
              accessibilityRole='button'
              onPress={() => router.push({ pathname: String(routeFor('C11')), params: { providerId: provider.data!.id } })}
              style={{ marginTop: 16 }}
            >
              <Text style={{ color: colors.primaryDark,}}>Voltar ao perfil</Text>
            </Pressable>
          ) : null}
        </Page>
      </DesignScreen>
    </SafeAreaView>
  );
}