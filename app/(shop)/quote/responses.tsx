import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api/client';

interface QuoteResponseItem {
  id: string;
  partName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  available: boolean;
  brand?: string;
}

interface QuoteResponse {
  id: string;
  partsStore: {
    id: string;
    companyName: string;
  };
  status: 'PENDING' | 'RESPONDED' | 'DECLINED';
  totalPrice: number;
  items: QuoteResponseItem[];
  respondedAt?: string;
}

const RESPONSE_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: 'Aguardando', color: '#f59e0b', bg: '#fef3c7' },
  RESPONDED: { label: 'Respondida', color: '#10b981', bg: '#d1fae5' },
  DECLINED: { label: 'Recusada', color: '#ef4444', bg: '#fee2e2' },
};

export default function QuoteResponsesScreen() {
  const router = useRouter();
  const { serviceOrderId, quoteRequestId } = useLocalSearchParams<{
    serviceOrderId: string;
    quoteRequestId: string;
  }>();

  const { data: responses, isLoading } = useQuery<QuoteResponse[]>({
    queryKey: ['shop', 'quote-responses', quoteRequestId],
    queryFn: async () => {
      const { data } = await api.get(
        `/api/quote-requests/${quoteRequestId}/responses`
      );
      return data.data;
    },
    enabled: !!quoteRequestId,
    refetchInterval: 10000,
  });

  function formatCurrency(value: number) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  const respondedResponses = responses?.filter(
    (r) => r.status === 'RESPONDED'
  );
  const cheapest = respondedResponses?.length
    ? respondedResponses.reduce((min, r) =>
        r.totalPrice < min.totalPrice ? r : min
      )
    : null;

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  function renderResponseCard(response: QuoteResponse) {
    const statusInfo =
      RESPONSE_STATUS[response.status] || RESPONSE_STATUS.PENDING;
    const isCheapest =
      response.status === 'RESPONDED' && cheapest?.id === response.id;

    return (
      <View
        key={response.id}
        style={[styles.responseCard, isCheapest && styles.responseCardBest]}
      >
        {isCheapest && (
          <View style={styles.bestBadge}>
            <Ionicons name="trophy" size={14} color="#f59e0b" />
            <Text style={styles.bestBadgeText}>Melhor Preco</Text>
          </View>
        )}

        <View style={styles.responseHeader}>
          <View style={styles.storeInfo}>
            <Ionicons name="storefront-outline" size={20} color="#2563eb" />
            <Text style={styles.storeName}>
              {response.partsStore.companyName}
            </Text>
          </View>
          <View
            style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}
          >
            <Text style={[styles.statusText, { color: statusInfo.color }]}>
              {statusInfo.label}
            </Text>
          </View>
        </View>

        {response.status === 'RESPONDED' && (
          <>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total:</Text>
              <Text style={styles.totalValue}>
                {formatCurrency(response.totalPrice)}
              </Text>
            </View>

            {response.respondedAt && (
              <Text style={styles.respondedDate}>
                Respondida em {formatDate(response.respondedAt)}
              </Text>
            )}

            {/* Items List */}
            <View style={styles.itemsSection}>
              <Text style={styles.itemsSectionTitle}>Itens:</Text>
              {response.items.map((item) => (
                <View key={item.id} style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>{item.partName}</Text>
                    {item.brand && (
                      <Text style={styles.itemBrand}>{item.brand}</Text>
                    )}
                  </View>
                  <View style={styles.itemPricing}>
                    <Text style={styles.itemQuantity}>x{item.quantity}</Text>
                    <Text
                      style={[
                        styles.itemPrice,
                        !item.available && styles.itemUnavailable,
                      ]}
                    >
                      {item.available
                        ? formatCurrency(item.totalPrice)
                        : 'Indisponivel'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {response.status === 'DECLINED' && (
          <Text style={styles.declinedText}>
            Esta loja recusou a cotacao.
          </Text>
        )}
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>{responses?.length ?? 0}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>
            {respondedResponses?.length ?? 0}
          </Text>
          <Text style={styles.summaryLabel}>Respondidas</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>
            {cheapest ? formatCurrency(cheapest.totalPrice) : '-'}
          </Text>
          <Text style={styles.summaryLabel}>Menor Preco</Text>
        </View>
      </View>

      {/* Responses */}
      {(responses ?? []).length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="time-outline" size={48} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>Aguardando respostas</Text>
          <Text style={styles.emptySubtitle}>
            As lojas de pecas ainda nao responderam a cotacao.
          </Text>
        </View>
      ) : (
        responses!.map(renderResponseCard)
      )}

      {/* Create Budget Button */}
      {(respondedResponses?.length ?? 0) > 0 && (
        <TouchableOpacity
          style={styles.createBudgetButton}
          onPress={() =>
            router.push(
              `/(shop)/budget/create?serviceOrderId=${serviceOrderId}&quoteRequestId=${quoteRequestId}`
            )
          }
          activeOpacity={0.7}
        >
          <Ionicons name="calculator-outline" size={22} color="#fff" />
          <Text style={styles.createBudgetButtonText}>Criar Orcamento</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  summaryNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: '#f1f5f9',
  },
  responseCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  responseCardBest: {
    borderWidth: 2,
    borderColor: '#fbbf24',
  },
  bestBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 10,
  },
  bestBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#f59e0b',
  },
  responseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  storeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  storeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    marginBottom: 4,
  },
  totalLabel: {
    fontSize: 15,
    color: '#64748b',
    fontWeight: '500',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2563eb',
  },
  respondedDate: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 10,
  },
  itemsSection: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  itemsSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '500',
  },
  itemBrand: {
    fontSize: 12,
    color: '#94a3b8',
  },
  itemPricing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemQuantity: {
    fontSize: 13,
    color: '#64748b',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  itemUnavailable: {
    color: '#ef4444',
    fontSize: 12,
  },
  declinedText: {
    fontSize: 14,
    color: '#94a3b8',
    fontStyle: 'italic',
    marginTop: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1e293b',
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
  },
  createBudgetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
    marginTop: 10,
  },
  createBudgetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
