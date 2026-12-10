import { useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '../../../shared/components/design';
import { ErrorMessage } from '../../../shared/ui';
import {
  bookingModalityLabel,
  bookingStatusLabel,
  canChangeBooking,
  canReviewBooking,
} from '../../../shared/utils/bookings';
import { errorMessage } from '../../../shared/utils/errors';
import { routeFor } from '../../../shared/constants/design/routes';
import { bookingsApi } from '../../../services';
import { useApiQuery } from '../../../shared/hooks/useApiQuery';
import { confirmAction } from '../../../shared/utils/confirm';
import { externalMapUrl, locationDescription, mapTiles, toCoordinates } from '../../../shared/utils/map';
import { DAY_SHORT_LABELS } from '../../../shared/utils/availability';

const MONTH_ABBR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function formatBookingDate(date: string): string {
  const [year, month, day] = date.split('-');
  if (!year || !month || !day) return date;
  const parsed = new Date(`${year}-${month}-${day}T12:00:00Z`);
  const weekday = DAY_SHORT_LABELS[parsed.getUTCDay()] ?? '';
  const monthIndex = Number(month) - 1;
  const monthLabel = MONTH_ABBR[monthIndex] ?? month;
  return `${weekday}, ${Number(day)} ${monthLabel} ${year}`;
}

function statusColors(status: string): { bg: string; text: string } {
  switch (status) {
    case 'pending':
      return { bg: '#FFF3CD', text: '#7A5A00' };
    case 'completed':
      return { bg: '#ECE7DE', text: '#4F5B54' };
    case 'cancelled':
      return { bg: '#FBE4E4', text: '#B3261E' };
    case 'expired':
      return { bg: '#ECE7DE', text: '#4F5B54' };
    default:
      return { bg: '#E6EFE9', text: '#24503F' };
  }
}

export default function ClientDetalhesDaReserva() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(['booking', bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const data = booking.data;
  const review = data?.review ?? null;
  const [tilesFailed, setTilesFailed] = useState(false);

  const service = data?.location ? toCoordinates(data.location.latitude, data.location.longitude) : null;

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
              onPress={() => router.push(routeFor('C25'))}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name='back' tint='#255C4D' />
            </Pressable>
            <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#1B2B24' }}>
              Detalhes da reserva
            </Text>
            <View style={{ width: 44, height: 44 }} />
          </View>

          {booking.isLoading ? <ActivityIndicator style={{ marginTop: 20 }} /> : null}
          <ErrorMessage
            message={
              booking.error
                ? errorMessage(booking.error, 'Não foi possível carregar a reserva.')
                : !bookingId
                  ? 'A reserva não foi identificada.'
                  : null
            }
            onRetry={() => void booking.refetch()}
          />

          {data ? (
            <>
              {/* Status row */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                {(() => {
                  const colors = statusColors(data.status);
                  return (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                      <Icon name='check' size={14} tint={colors.text} />
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                        {bookingStatusLabel(data.status)}
                      </Text>
                    </View>
                  );
                })()}
                <Text style={{ fontSize: 13, color: '#4F5B54' }}>
                  Reserva <Text style={{ fontWeight: '700', color: '#1B2B24' }}>{data.reference}</Text>
                </Text>
              </View>

              {/* Title + professional */}
              <Text style={{ fontSize: 26, fontWeight: '700', color: '#1B2B24', marginTop: 16 }}>{data.serviceName}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#E6EFE9', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name='user' size={16} tint='#24503F' />
                </View>
                <Text style={{ fontSize: 15, color: '#4F5B54', marginLeft: 8 }}>
                  com <Text style={{ fontWeight: '700', color: '#1B2B24' }}>{data.providerName}</Text>
                </Text>
              </View>

              {/* Summary card */}
              <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECE7DE', borderRadius: 16, paddingVertical: 4, paddingHorizontal: 16, marginTop: 20 }}>
                {[
                  { icon: 'calendar' as const, label: 'Data', value: formatBookingDate(data.date) },
                  { icon: 'calendar' as const, label: 'Horário', value: `${data.startTime} – ${data.endTime}` },
                  { icon: 'pin' as const, label: 'Local', value: bookingModalityLabel(data.modality) },
                ].map((row, index) => (
                  <View key={row.label} style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: index === 0 ? 0 : 1, borderTopColor: '#F0ECE4' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Icon name={row.icon} size={18} tint='#24503F' />
                      <Text style={{ fontSize: 14, color: '#4F5B54' }}>{row.label}</Text>
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#1B2B24' }}>{row.value}</Text>
                  </View>
                ))}
                <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#F0ECE4' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Icon name='wallet' size={18} tint='#24503F' />
                    <Text style={{ fontSize: 14, color: '#4F5B54' }}>Valor</Text>
                  </View>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#24503F' }}>
                    {data.quote.totalKz.toLocaleString('pt-AO')} Kz
                  </Text>
                </View>
              </View>

              {/* About service */}
              {data.description ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24', marginBottom: 12 }}>Sobre o serviço</Text>
                  <Text style={{ fontSize: 15, lineHeight: 23, color: '#4F5B54' }}>{data.description}</Text>
                </View>
              ) : null}

              {/* Location */}
              {data.location ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24', marginBottom: 12 }}>Local do serviço</Text>
                  {service && !tilesFailed ? (
                    <View style={{ height: 140, borderRadius: 16, overflow: 'hidden', backgroundColor: '#E6EFE9', position: 'relative' }}>
                      {mapTiles(service, 480, 140).map((tile) => (
                        <Image
                          key={tile.key}
                          source={{ uri: tile.url }}
                          style={{ position: 'absolute', left: tile.left, top: tile.top, width: 256, height: 256 }}
                          resizeMode='cover'
                          onError={() => setTilesFailed(true)}
                        />
                      ))}
                      <View
                        pointerEvents='none'
                        style={{ position: 'absolute', left: 480 / 2 - 9, top: 140 / 2 - 18, alignItems: 'center' }}
                      >
                        <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#24503F' }} />
                      </View>
                      <Text style={{ position: 'absolute', right: 8, bottom: 8, fontSize: 9, color: '#4F5B54', backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 4, borderRadius: 4 }}>
                        © OpenStreetMap · © CARTO
                      </Text>
                    </View>
                  ) : null}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: '#1B2B24' }}>{data.location.label ?? data.providerName}</Text>
                      <Text style={{ fontSize: 13, color: '#4F5B54', marginTop: 2 }}>
                        {locationDescription(data.location)}
                      </Text>
                    </View>
                    {service ? (
                      <Pressable
                        accessibilityRole='button'
                        accessibilityLabel='Abrir no mapa'
                        onPress={() => void Linking.openURL(externalMapUrl(service))}
                        style={{ height: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 2, borderColor: '#24503F', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#24503F' }}>Abrir no mapa</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ) : null}

              {review ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: '#1B2B24', marginBottom: 12 }}>A tua avaliação</Text>
                  <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECE7DE', borderRadius: 16, padding: 16 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#1B2B24' }}>{'★'.repeat(review.rating)}</Text>
                    <Text style={{ marginTop: 8, fontSize: 14, lineHeight: 20, color: '#4F5B54' }}>{review.comment}</Text>
                  </View>
                </View>
              ) : canReviewBooking(data.status, false) ? (
                <Pressable
                  accessibilityRole='button'
                  onPress={() => router.push({ pathname: String(routeFor('C31')), params: { bookingId } })}
                  style={{ marginTop: 20, height: 44, borderRadius: 12, borderWidth: 1, borderColor: '#ECE7DE', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '600', color: '#24503F' }}>Avaliar serviço</Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>

      {data && canChangeBooking(data.status) ? (
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FAF8F4', borderTopWidth: 1, borderTopColor: '#ECE7DE', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 }}>
          <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', flexDirection: 'row', gap: 12 }}>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Cancelar reserva'
              onPress={async () => {
                const confirmed = await confirmAction('Cancelar esta reserva?', { title: 'Cancelar reserva', confirmLabel: 'Sim, cancelar', destructive: true });
                if (confirmed) router.push({ pathname: String(routeFor('C37')), params: { bookingId } });
              }}
              style={{ flex: 1, height: 52, borderRadius: 14, borderWidth: 2, borderColor: '#B3261E', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#B3261E' }}>Cancelar reserva</Text>
            </Pressable>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Reagendar'
              onPress={() => router.push({ pathname: String(routeFor('C51')), params: { bookingId } })}
              style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: '#24503F', alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>Reagendar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
