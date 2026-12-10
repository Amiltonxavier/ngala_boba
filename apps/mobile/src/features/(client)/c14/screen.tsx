import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '../../../shared/components/design';
import { photoServiceImage } from '../../../shared/constants/design/icons';
import { catalogApi } from '../../../services';
import { useApiQuery } from '../../../shared/hooks/useApiQuery';
import { ErrorMessage } from '../../../shared/ui';
import { routeFor } from '../../../shared/constants/design/routes';
import { serviceModeLabel } from '../../../shared/utils/serviceMode';

export default function ClientDetalhesServico() {
  const { serviceId, providerId } = useLocalSearchParams<{ serviceId?: string; providerId?: string }>();
  const service = useApiQuery(['services', serviceId], () => catalogApi.service(serviceId!), { enabled: Boolean(serviceId) });
  const item = service.data;
  const [activePhoto, setActivePhoto] = useState(0);

  const photos = item?.photos?.length ? item.photos : [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FAF8F4' }} edges={['top']}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: '100%', maxWidth: 480, paddingHorizontal: 20 }}>
          {/* Top bar */}
          <View style={{ height: 56, flexDirection: 'row', alignItems: 'center' }}>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Voltar'
              onPress={() => router.back()}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name='back' tint='#255C4D' />
            </Pressable>
            <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#1B2B24' }}>
              Detalhes do serviço
            </Text>
            <View style={{ width: 44, height: 44 }} />
          </View>

          {service.isLoading ? <ActivityIndicator style={{ marginTop: 20 }} /> : null}
          <ErrorMessage message={service.error instanceof Error ? service.error.message : null} onRetry={() => void service.refetch()} />

          {!item ? (
            <Text style={{ marginTop: 20, color: '#4F5B54' }}>Não foi possível carregar os detalhes deste serviço.</Text>
          ) : (
            <>
              {/* Gallery */}
              <View style={{ marginTop: 8 }}>
                <View style={{ position: 'relative' }}>
                  <Image
                    source={{ uri: photos[activePhoto] ?? photoServiceImage }}
                    style={{ width: '100%', height: 240, borderRadius: 20 }}
                    resizeMode='cover'
                  />
                  {photos.length > 1 ? (
                    <View style={{ position: 'absolute', bottom: 12, right: 12, backgroundColor: '#1B2B24', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
                        {activePhoto + 1} / {photos.length}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {photos.length > 1 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 10 }}>
                    {photos.map((photo, index) => (
                      <Pressable
                        key={photo}
                        accessibilityRole='button'
                        accessibilityLabel={`Foto ${index + 1}`}
                        onPress={() => setActivePhoto(index)}
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 12,
                          overflow: 'hidden',
                          borderWidth: index === activePhoto ? 2 : 0,
                          borderColor: '#24503F',
                        }}
                      >
                        <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} resizeMode='cover' />
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : null}
              </View>

              {/* Title + price */}
              <Text style={{ fontSize: 26, fontWeight: '700', color: '#1B2B24', marginTop: 20 }}>{item.name}</Text>
              <Text style={{ fontSize: 26, fontWeight: '700', color: '#24503F', marginTop: 4 }}>
                {item.priceKz.toLocaleString('pt-AO')} Kz
              </Text>

              {/* Info cards */}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
                <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECE7DE', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' }}>
                  <Icon name='calendar' size={20} tint='#24503F' />
                  <Text style={{ fontSize: 12, color: '#4F5B54', marginTop: 4 }}>Duração</Text>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#1B2B24', marginTop: 2 }}>{item.durationMinutes} min</Text>
                </View>
                <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECE7DE', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' }}>
                  <Icon name='pin' size={20} tint='#24503F' />
                  <Text style={{ fontSize: 12, color: '#4F5B54', marginTop: 4 }}>Local</Text>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#1B2B24', marginTop: 2 }}>{serviceModeLabel(item.serviceMode)}</Text>
                </View>
                {item.addons?.length ? (
                  <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECE7DE', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' }}>
                    <Icon name='plus' size={20} tint='#24503F' />
                    <Text style={{ fontSize: 12, color: '#4F5B54', marginTop: 4 }}>Extras</Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#1B2B24', marginTop: 2 }}>
                      {item.addons.length} {item.addons.length === 1 ? 'disponível' : 'disponíveis'}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* About */}
              {item.description ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24', marginBottom: 12 }}>Sobre o serviço</Text>
                  <Text style={{ fontSize: 15, lineHeight: 23, color: '#4F5B54' }}>{item.description}</Text>
                </View>
              ) : null}

              {/* Professional */}
              {item.provider ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24', marginBottom: 12 }}>Profissional</Text>
                  <Pressable
                    accessibilityRole='button'
                    accessibilityLabel='Ver perfil do profissional'
                    onPress={() => router.push({ pathname: String(routeFor('C11')), params: { providerId: item.provider.id } })}
                    style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECE7DE', borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                  >
                    <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#E6EFE9', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name='user' size={24} tint='#24503F' />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#1B2B24' }}>{item.provider.displayName}</Text>
                      <Text style={{ fontSize: 13, color: '#24503F', marginTop: 2 }}>Ver perfil</Text>
                    </View>
                    <View style={{ transform: [{ rotate: '180deg' }] }}>
                      <Icon name='back' size={18} tint='#4F5B54' />
                    </View>
                  </Pressable>
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      {item ? (
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FAF8F4', borderTopWidth: 1, borderTopColor: '#ECE7DE', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 }}>
          <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center' }}>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Escolher data e horário'
              disabled={!serviceId || !providerId}
              onPress={() => router.push({ pathname: String(routeFor('C15')), params: { serviceId, providerId } })}
              style={{ height: 54, borderRadius: 14, backgroundColor: '#24503F', alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 16 }}>Escolher data e horário</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
