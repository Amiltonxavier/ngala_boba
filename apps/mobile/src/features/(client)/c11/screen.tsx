import { useState } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../../shared/components/design';
import { photoProfessionalImage } from '../../../shared/constants/design/icons';
import { providersApi } from '../../../services';
import { useApiQuery } from '../../../shared/hooks/useApiQuery';
import { ErrorMessage } from '../../../shared/ui';
import { routeFor } from '../../../shared/constants/design/routes';
import { useSessionStore } from '../../../store/sessionStore';
import { smsUrl, telUrl, whatsappContactUrl } from '../../../shared/utils/contact';
import { showAlert } from '../../../shared/utils/alert';
import { buildShareText, whatsappShareUrl } from '../../../shared/utils/sharing';
import { scheduleLabel } from '../../../shared/utils/availability';
import { serviceModeLabel } from '../../../shared/utils/serviceMode';

export default function ClientAnaManuel() {
  const [imageFailed, setImageFailed] = useState(false);
  const { providerId } = useLocalSearchParams<{ providerId?: string }>();
  const currentUserId = useSessionStore((state) => state.user?.id);
  const provider = useApiQuery(['providers', providerId], () => providersApi.get(providerId!), { enabled: Boolean(providerId) });
  const profile = provider.data;
  const isOwner = Boolean(profile?.userId && currentUserId === profile.userId);
  const contactPhone = profile?.contactPhone;

  const openContact = async (channel: 'call' | 'whatsapp' | 'sms', url: string) => {
    if (!profile) return;
    void providersApi.revealContact(profile.id, channel).catch(() => undefined);
    try {
      await Linking.openURL(url);
    } catch {
      showAlert('Não foi possível abrir', 'Copia o número e tenta a partir da app correspondente.');
    }
  };

  const contactMessage = `Olá, vi o teu perfil na Ngala boba${profile ? ` (${profile.displayName})` : ''}`;

  const handleShare = async () => {
    if (!profile) return;
    try {
      const link = await (await import('../../../services')).sharesApi.create({ kind: 'provider', targetId: profile.id });
      const text = buildShareText({ kind: 'provider', title: profile.displayName, url: link.url });
      try {
        await Linking.openURL(whatsappShareUrl(text));
      } catch {
        try {
          await Share.share({ message: text });
        } catch {
          showAlert('Link pronto', 'Não foi possível abrir o WhatsApp. Copia o link que aparece no ecrã.');
        }
      }
    } catch (error) {
      showAlert('Não foi possível partilhar', 'Tenta novamente dentro de instantes.');
    }
  };

  const insets = { bottom: 0 };

  if (!providerId) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#FAF8F4' }}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
          <ErrorMessage message='Abre este perfil a partir dos resultados da pesquisa.' />
        </View>
      </SafeAreaView>
    );
  }

  const serviceModes = new Set(profile?.services.map((service) => service.serviceMode) ?? []);
  const attendanceMode =
    serviceModes.size === 0
      ? 'No estabelecimento'
      : serviceModes.has('BOTH') || (serviceModes.has('ESTABLISHMENT') && serviceModes.has('DOMICILE'))
        ? 'No estabelecimento ou ao domicílio'
        : serviceModes.has('DOMICILE') && !serviceModes.has('ESTABLISHMENT')
          ? 'Ao domicílio'
          : 'No estabelecimento';


  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FAF8F4' }} edges={['top']}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar */}
        <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }}>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Voltar'
            onPress={() => router.back()}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name='back' tint='#255C4D' />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Partilhar'
            onPress={handleShare}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontSize: 18, color: '#255C4D' }}>↗</Text>
          </Pressable>
        </View>

        {provider.isLoading ? <View style={{ marginTop: 20 }}><SkeletonList rows={3} /></View> : null}
        <ErrorMessage message={provider.error instanceof Error ? provider.error.message : null} onRetry={() => void provider.refetch()} />

        {profile ? (
          <View style={{ paddingHorizontal: 20 }}>
            {/* Cover */}
            {profile.photoUrl && !imageFailed ? (
              <Image
                source={{ uri: profile.photoUrl }}
                onError={() => setImageFailed(true)}
                style={{ height: 150, width: '100%', borderRadius: 20 }}
                resizeMode='cover'
              />
            ) : (
              <Image source={photoProfessionalImage} style={{ height: 150, width: '100%', borderRadius: 20 }} resizeMode='cover' />
            )}

            {/* Avatar overlapping */}
            <View style={{ marginTop: -40, paddingLeft: 16 }}>
              <View style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#FAF8F4', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
                {profile.photoUrl && !imageFailed ? (
                  <Image source={{ uri: profile.photoUrl }} style={{ width: 80, height: 80 }} resizeMode='cover' />
                ) : (
                  <Image source={photoProfessionalImage} style={{ width: 80, height: 80 }} resizeMode='cover' />
                )}
              </View>
            </View>

            {/* Identity */}
            <View style={{ marginTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text numberOfLines={1} ellipsizeMode='tail' style={{ fontSize: 26, fontWeight: '700', color: '#1B2B24', flexShrink: 1 }}>
                  {profile.displayName}
                </Text>
                {profile.isVerified ? (
                  <View style={{ marginLeft: 8 }}>
                    <Icon name='check' size={20} tint='#246247' />
                  </View>
                ) : null}
              </View>
              <Text style={{ fontSize: 15, color: '#4F5B54', marginTop: 4 }}>
                {profile.categories.map((item) => item.category.name).join(' · ')}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
                <Icon name="star" size={14} tint="#E0A526" />
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#1B2B24', marginLeft: 4 }}>
                  {profile.rating !== null ? profile.rating.toLocaleString('pt-AO') : '—'}
                </Text>
                <Text style={{ fontSize: 14, color: '#4F5B54', marginLeft: 4 }}>
                  ({profile.reviewCount} {profile.reviewCount === 1 ? 'avaliação' : 'avaliações'})
                </Text>
                <Text style={{ fontSize: 14, color: '#4F5B54', marginLeft: 8 }}>·</Text>
                <Icon name='pin' size={14} tint='#4F5B54' />
                <Text style={{ fontSize: 14, color: '#4F5B54', marginLeft: 4 }}>
                  {profile.neighborhood}, {profile.city}
                </Text>
              </View>
            </View>

            {/* Contact buttons */}
            {contactPhone ? (
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                <Pressable
                  accessibilityRole='button'
                  accessibilityLabel='Ligar'
                  onPress={() => void openContact('call', telUrl(contactPhone))}
                  style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: '#24503F', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>Ligar</Text>
                </Pressable>
                <Pressable
                  accessibilityRole='button'
                  accessibilityLabel='WhatsApp'
                  onPress={() => void openContact('whatsapp', whatsappContactUrl(contactPhone, contactMessage))}
                  style={{ flex: 1, height: 52, borderRadius: 14, borderWidth: 2, borderColor: '#24503F', backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                >
                  <Icon name='chat' size={18} tint='#24503F' />
                  <Text style={{ color: '#24503F', fontWeight: '700', fontSize: 15 }}>WhatsApp</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Services */}
            {profile.services.length ? (
              <View style={{ marginTop: 28 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24' }}>Serviços</Text>
                  <Pressable accessibilityRole='button' accessibilityLabel='Ver todos os serviços'>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#24503F' }}>Ver todos</Text>
                  </Pressable>
                </View>
                <View style={{ gap: 10 }}>
                  {profile.services.map((service) => (
                    <Pressable
                      key={service.id}
                      accessibilityRole='button'
                      onPress={() => router.push({ pathname: String(routeFor('C14')), params: { serviceId: service.id, providerId: profile.id } })}
                      style={{ flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 10, gap: 12 }}
                    >
                      {service.photos[0] ? (
                        <Image source={{ uri: service.photos[0] }} style={{ width: 76, height: 76, borderRadius: 12 }} resizeMode='cover' />
                      ) : (
                        <View style={{ width: 76, height: 76, borderRadius: 12, backgroundColor: '#E6EFE9' }} />
                      )}
                      <View style={{ flex: 1, justifyContent: 'center' }}>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1B2B24' }}>{service.name}</Text>
                        <Text style={{ fontSize: 13, color: '#4F5B54', marginTop: 2 }}>{service.durationMinutes} min · {serviceModeLabel(service.serviceMode)}</Text>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#24503F', marginTop: 4 }}>{service.priceKz.toLocaleString('pt-AO')} Kz</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Location */}
            <View style={{ marginTop: 28 }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24', marginBottom: 12 }}>Localização</Text>
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#E6EFE9', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name='pin' size={20} tint='#24503F' />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#1B2B24' }}>{profile.neighborhood}, {profile.city}</Text>
                  <Text style={{ fontSize: 13, color: '#4F5B54', marginTop: 2 }}>{attendanceMode}</Text>
                </View>
                <Pressable
                  accessibilityRole='button'
                  accessibilityLabel='Ver localização no mapa'
                  onPress={() => router.push({ pathname: '/client/c44', params: { providerId: profile.id } })}
                  style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#E6EFE9', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Icon name='pin' size={18} tint='#24503F' />
                </Pressable>
              </View>
            </View>

            {/* Working hours */}
            <View style={{ marginTop: 28 }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24', marginBottom: 12 }}>Horário de trabalho</Text>
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12 }}>
                {!profile.schedules?.length ? (
                  <Text style={{ fontSize: 13, color: '#4F5B54' }}>Horário não definido.</Text>
                ) : null}
                <View style={{ gap: 6 }}>
                  {(profile.schedules ?? []).map((schedule) => (
                    <Text key={schedule.id} style={{ fontSize: 14, color: '#1B2B24' }}>
                      {scheduleLabel(schedule.dayOfWeek, schedule.startTime, schedule.endTime)}
                    </Text>
                  ))}
                </View>
              </View>
            </View>

            {/* Portfolio */}
            {profile.portfolio.length ? (
              <View style={{ marginTop: 28 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24' }}>Portfólio</Text>
                  <Pressable accessibilityRole='button' accessibilityLabel='Ver todo o portfólio'>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#24503F' }}>Ver todos</Text>
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {profile.portfolio.map((item) => (
                    <View key={item.id} style={{ width: '48%', aspectRatio: 1, borderRadius: 14, overflow: 'hidden' }}>
                      <Image source={{ uri: item.imageUrl }} style={{ width: '100%', height: '100%' }} resizeMode='cover' />
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {/* About */}
            {profile.bio ? (
              <View style={{ marginTop: 28 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24', marginBottom: 12 }}>Sobre</Text>
                <Text style={{ fontSize: 15, lineHeight: 23, color: '#4F5B54' }}>{profile.bio}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  {profile.categories.map((item) => (
                    <View key={item.category.id} style={{ backgroundColor: '#E6EFE9', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                      <Text style={{ fontSize: 13, color: '#24503F', fontWeight: '600' }}>{item.category.name}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Trust & safety */}
            <View style={{ marginTop: 28 }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24', marginBottom: 12 }}>Confiança e segurança</Text>
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  {[
                    { label: 'Identidade verificada', ok: profile.isVerified },
                    { label: 'Perfil activo', ok: true },
                    { label: 'Serviços publicados', ok: profile.services.length > 0 },
                    { label: 'Portfólio disponível', ok: profile.portfolio.length > 0 },
                  ].map((item) => (
                    <View key={item.label} style={{ width: '47%', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Icon name='check' size={16} tint={item.ok ? '#246247' : '#9AA5A0'} />
                      <Text style={{ fontSize: 13, color: '#1B2B24', flexShrink: 1 }}>{item.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {/* Reviews */}
            {profile.reviews?.length ? (
              <View style={{ marginTop: 28 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24' }}>Avaliações</Text>
                  <Pressable
                    accessibilityRole='button'
                    accessibilityLabel='Ver avaliações'
                    onPress={() => router.push({ pathname: String(routeFor('C13')), params: { providerId: profile.id } })}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#24503F' }}>Ver avaliações</Text>
                  </Pressable>
                </View>
                <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, alignItems: 'center' }}>
                  <Text style={{ fontSize: 34, fontWeight: '700', color: '#1B2B24' }}>
                    {profile.rating !== null ? profile.rating.toLocaleString('pt-AO') : '—'}
                  </Text>
                  <View style={{ flexDirection: "row", marginTop: 4 }}><Icon name="star" size={16} tint="#E0A526" /><Icon name="star" size={16} tint="#E0A526" /><Icon name="star" size={16} tint="#E0A526" /><Icon name="star" size={16} tint="#E0A526" /><Icon name="star" size={16} tint="#E0A526" /></View>
                  <Text style={{ fontSize: 13, color: '#4F5B54', marginTop: 4 }}>
                    Baseado em {profile.reviewCount} {profile.reviewCount === 1 ? 'avaliação' : 'avaliações'}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {/* Fixed bottom action bar */}
      {contactPhone ? (
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FAF8F4', borderTopColor: '#ECE7DE', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16, flexDirection: 'row', gap: 12 }}>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Ligar'
            onPress={() => void openContact('call', telUrl(contactPhone))}
            style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: '#24503F', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>Ligar</Text>
          </Pressable>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='WhatsApp'
            onPress={() => void openContact('whatsapp', whatsappContactUrl(contactPhone, contactMessage))}
            style={{ flex: 1, height: 52, borderRadius: 14, borderWidth: 2, borderColor: '#24503F', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: '#24503F', fontWeight: '700', fontSize: 15 }}>WhatsApp</Text>
          </Pressable>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Enviar mensagem'
            onPress={() => void openContact('sms', smsUrl(contactPhone, contactMessage, Platform.OS === 'ios' ? 'ios' : 'android'))}
            style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name='chat' size={22} tint='#24503F' />
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}