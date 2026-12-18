import { colors } from "../../../theme/tokens";
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SkeletonList } from "../../../shared/components/Skeleton";
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Display, Icon, Timeline } from '../../../shared/components/design';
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
import { LocationMap } from '../../../shared/components/LocationMap';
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
      return { bg: colors.warningSoft, text: colors.warning };
    case 'completed':
      return { bg: colors.tileStrong, text: colors.muted };
    case 'cancelled':
      return { bg: colors.errorSoft, text: colors.error };
    case 'expired':
      return { bg: colors.tileStrong, text: colors.muted };
    default:
      return { bg: colors.tile, text: colors.primaryDark };
  }
}

export default function ClientDetalhesDaReserva() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(['booking', bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const data = booking.data;
  const review = data?.review ?? null;
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
  const confirmCompletion = useMutation({ mutationFn: () => bookingsApi.confirmCompletion(bookingId!), onSuccess: refresh });
  const dispute = useMutation({ mutationFn: () => bookingsApi.dispute(bookingId!), onSuccess: refresh });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top']}>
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
              <Icon name='back' tint={colors.primary} />
            </Pressable>
            <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, color: colors.ink }}>
              Detalhes da reserva
            </Text>
            <View style={{ width: 44, height: 44 }} />
          </View>

                     {booking.isLoading ? <View style={{ marginTop: 20 }}><SkeletonList rows={3} /></View> : null}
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
                      <Text style={{ fontSize: 14, color: colors.text }}>
                        {bookingStatusLabel(data.status)}
                      </Text>
                    </View>
                  );
                })()}
                <Display className="text-center">{data.reference}</Display>
              </View>

              {/* Title + professional */}
              <Text style={{ fontSize: 26, color: colors.ink, marginTop: 16 }}>{data.serviceName}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.tile, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name='user' size={16} tint={colors.primaryDark} />
                </View>
                <Text style={{ fontSize: 15, color: colors.muted, marginLeft: 8 }}>
                  com <Text style={{ color: colors.ink }}>{data.providerName}</Text>
                </Text>
              </View>

              {/* Summary card */}
              <View style={{ backgroundColor: colors.surface, borderRadius: 16, paddingVertical: 4, paddingHorizontal: 16, marginTop: 20 }}>
                {[
                  { icon: 'calendar' as const, label: 'Data', value: formatBookingDate(data.date) },
                  { icon: 'calendar' as const, label: 'Horário', value: `${data.startTime} – ${data.endTime}` },
                  { icon: 'pin' as const, label: 'Local', value: bookingModalityLabel(data.modality) },
                ].map((row, index) => (
                  <View key={row.label} style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: index === 0 ? 0 : 1, borderTopColor: colors.tileStrong }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Icon name={row.icon} size={18} tint={colors.primaryDark} />
                      <Text style={{ fontSize: 14, color: colors.muted }}>{row.label}</Text>
                    </View>
                    <Text style={{ fontSize: 15, color: colors.ink }}>{row.value}</Text>
                  </View>
                ))}
                <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopColor: colors.tileStrong }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Icon name='wallet' size={18} tint={colors.primaryDark} />
                    <Text style={{ fontSize: 14, color: colors.muted }}>Valor</Text>
                  </View>
                  <Text style={{ fontSize: 18, color: colors.primaryDark }}>
                    {data.quote.totalKz.toLocaleString('pt-AO')} Kz
                  </Text>
                </View>
              </View>

              {/* About service */}
              {data.description ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, color: colors.ink, marginBottom: 12 }}>Sobre o serviço</Text>
                  <Text style={{ fontSize: 15, lineHeight: 23, color: colors.muted }}>{data.description}</Text>
                </View>
              ) : null}

              {/* Location */}
              {data.location ? (
                <View style={{ marginTop: 28 }}>
                  <LocationMap location={data.location} />
                </View>
              ) : null}

              {data?.status === 'awaiting_confirmation' ? (
                <View style={{ marginTop: 20, gap: 12 }}>
                  <Text style={{ fontSize: 15, color: colors.ink }}>
                    O profissional marcou o serviço como concluído. Confirma ou contesta?
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Pressable
                      accessibilityRole='button'
                      disabled={confirmCompletion.isPending || dispute.isPending}
                      onPress={() => confirmCompletion.mutate()}
                      style={{ flex: 1, height: 48, borderRadius: 12, backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Text style={{ color: colors.surface,}}>
                        {confirmCompletion.isPending ? 'A confirmar…' : 'Confirmar conclusão'}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole='button'
                      disabled={confirmCompletion.isPending || dispute.isPending}
                      onPress={() => dispute.mutate()}
                      style={{ flex: 1, height: 48, borderRadius: 12, borderWidth: 2, borderColor: colors.error, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Text style={{ color: colors.error,}}>
                        {dispute.isPending ? 'A contestar…' : 'Contestar'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {review ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, color: colors.ink, marginBottom: 12 }}>A tua avaliação</Text>
                  <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 16 }}>
                    <View style={{ flexDirection: "row" }}>{Array.from({ length: review.rating }).map((_, i) => <Icon key={i} name="star" size={16} tint={colors.amber} />)}</View>
                    <Text style={{ marginTop: 8, fontSize: 14, lineHeight: 20, color: colors.muted }}>{review.comment}</Text>
                  </View>
                </View>
              ) : canReviewBooking(data.status, false) ? (
                <Pressable
                  accessibilityRole='button'
                  onPress={() => router.push({ pathname: String(routeFor('C31')), params: { bookingId } })}
                  style={{ marginTop: 20, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ fontSize: 14, color: colors.primaryDark }}>Avaliar serviço</Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>

      {data && canChangeBooking(data.status) ? (
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.surface, borderTopColor: colors.tileStrong, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 }}>
          <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', flexDirection: 'row', gap: 12 }}>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Cancelar reserva'
              onPress={async () => {
                const confirmed = await confirmAction('Cancelar esta reserva?', { title: 'Cancelar reserva', confirmLabel: 'Sim, cancelar', destructive: true });
                if (confirmed) router.push({ pathname: String(routeFor('C37')), params: { bookingId } });
              }}
              style={{ flex: 1, height: 52, borderRadius: 14, borderWidth: 2, borderColor: colors.error, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 15, color: colors.error }}>Cancelar reserva</Text>
            </Pressable>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Reagendar'
              onPress={() => router.push({ pathname: String(routeFor('C51')), params: { bookingId } })}
              style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 15, color: colors.surface }}>Reagendar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
