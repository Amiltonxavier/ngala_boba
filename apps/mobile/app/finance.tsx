import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { BackLink, Badge, Card, EmptyState, ErrorState, Loading, Money, Screen } from "../src/components/ui";
import { api } from "../src/lib/api";

interface CommissionRecord {
  id: string;
  reference: string;
  date: string;
  bookingTotalKz: number;
  rate: number;
  commissionKz: number;
  providerPayoutKz: number;
  status: string;
}

export default function FinanceScreen() {
  const finance = useQuery({
    queryKey: ["finance"],
    queryFn: () => api<CommissionRecord[]>("/payments/finance"),
  });

  const totals = (finance.data ?? []).reduce(
    (sum, record) => ({
      commission: sum.commission + record.commissionKz,
      payout: sum.payout + record.providerPayoutKz,
    }),
    { commission: 0, payout: 0 },
  );

  return (
    <Screen>
      <BackLink />
      <View className="px-6 pt-2">
        <Text className="text-[26px] font-bold text-ink">Finanças</Text>
        <Text className="mt-1 text-[14px] text-muted">Comissões e repasses por reserva.</Text>

        {finance.isLoading ? (
          <Loading />
        ) : finance.isError ? (
          <ErrorState message="Não foi possível carregar o histórico financeiro." retry={() => void finance.refetch()} />
        ) : (finance.data ?? []).length === 0 ? (
          <EmptyState title="Sem movimentos" message="Os repasses aparecem após as reservas." />
        ) : (
          <View className="mt-5 flex-row gap-3">
            <View className="flex-1 rounded-card bg-white p-4">
              <Text className="text-[12px] text-muted">Recebido</Text>
              <Money amountKz={totals.payout} className="mt-1 text-[17px]" />
            </View>
            <View className="flex-1 rounded-card bg-white p-4">
              <Text className="text-[12px] text-muted">Comissão</Text>
              <Money amountKz={totals.commission} className="mt-1 text-[17px]" />
            </View>
          </View>
        )}

        <View className="mt-5">
          {(finance.data ?? []).map((record) => (
            <Card key={record.id}>
              <View className="flex-row justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-[15px] font-bold text-ink">{record.reference}</Text>
                  <Text className="text-[12px] text-muted">{record.date.slice(0, 10)} · {(record.rate * 100).toFixed(0)}%</Text>
                </View>
                <Badge label={record.status} />
              </View>
              <View className="mt-2 flex-row justify-between">
                <Text className="text-[13px] text-muted">Total da reserva</Text>
                <Money amountKz={record.bookingTotalKz} />
              </View>
              <View className="mt-1 flex-row justify-between">
                <Text className="text-[13px] text-muted">Comissão</Text>
                <Money amountKz={record.commissionKz} />
              </View>
              <View className="mt-1 flex-row justify-between">
                <Text className="text-[13px] font-semibold text-ink">Repasse</Text>
                <Money amountKz={record.providerPayoutKz} />
              </View>
            </Card>
          ))}
        </View>
      </View>
    </Screen>
  );
}
