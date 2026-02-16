import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import api from '@/lib/api/client';

interface BudgetItem {
  id: string;
  partName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  brand?: string;
  partsStore?: {
    companyName: string;
  };
}

interface BudgetDetail {
  id: string;
  status: 'PENDING' | 'SENT' | 'APPROVED' | 'REJECTED';
  laborCost: number;
  partsTotal: number;
  totalAmount: number;
  items: BudgetItem[];
  serviceOrder: {
    id: string;
    description: string;
    vehicle: {
      brand: string;
      model: string;
      year: number;
      plate: string;
    };
    client: {
      name: string;
      email: string;
    };
  };
  sentAt?: string;
  respondedAt?: string;
  createdAt: string;
}

const BUDGET_STATUS: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  PENDING: { label: 'Pendente', color: '#f59e0b', bg: '#fef3c7', icon: 'time-outline' },
  SENT: { label: 'Enviado', color: '#3b82f6', bg: '#dbeafe', icon: 'send-outline' },
  APPROVED: { label: 'Aprovado', color: '#10b981', bg: '#d1fae5', icon: 'checkmark-circle-outline' },
  REJECTED: { label: 'Rejeitado', color: '#ef4444', bg: '#fee2e2', icon: 'close-circle-outline' },
};

export default function ShopBudgetDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: budget, isLoading } = useQuery<BudgetDetail>({
    queryKey: ['shop', 'budget', id],
    queryFn: async () => {
      const { data } = await api.get(`/api/budgets/${id}`);
      return data.data;
    },
    enabled: !!id,
  });

  const sendMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/api/budgets/${id}/send`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop', 'budget', id] });
      Toast.show({
        type: 'success',
        text1: 'Orcamento enviado',
        text2: 'O orcamento foi enviado ao cliente.',
      });
    },
    onError: () => {
      Toast.show({
        type: 'error',
        text1: 'Erro',
        text2: 'Nao foi possivel enviar o orcamento.',
      });
    },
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
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function handleSend() {
    Alert.alert(
      'Enviar Orcamento',
      `Deseja enviar este orcamento de ${formatCurrency(budget!.totalAmount)} ao cliente ${budget!.serviceOrder.client.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Enviar', onPress: () => sendMutation.mutate() },
      ]
    );
  }

  if (isLoading || !budget) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const statusInfo = BUDGET_STATUS[budget.status] || BUDGET_STATUS.PENDING;
  const canSend = budget.status === 'PENDING';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Status */}
      <View style={styles.statusSection}>
        <View style={[styles.statusBadgeLarge, { backgroundColor: statusInfo.bg }]}>
          <Ionicons
            name={statusInfo.icon as keyof typeof Ionicons.glyphMap}
            size={20}
            color={statusInfo.color}
          />
          <Text style={[styles.statusTextLarge, { color: statusInfo.color }]}>
            {statusInfo.label}
          </Text>
        </View>
        <Text style={styles.dateText}>Criado em {formatDate(budget.createdAt)}</Text>
      </View>

      {/* Vehicle + Client Info */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="car-outline" size={20} color="#2563eb" />
          <Text style={styles.cardTitle}>
            {budget.serviceOrder.vehicle.brand}{' '}
            {budget.serviceOrder.vehicle.model}
          </Text>
        </View>
        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Placa:</Text>
            <Text style={styles.infoValue}>
              {budget.serviceOrder.vehicle.plate}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Cliente:</Text>
            <Text style={styles.infoValue}>
              {budget.serviceOrder.client.name}
            </Text>
          </View>
        </View>
      </View>

      {/* Items */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="list-outline" size={20} color="#2563eb" />
          <Text style={styles.cardTitle}>
            Itens ({budget.items.length})
          </Text>
        </View>
        <View style={styles.cardBody}>
          {budget.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.partName}</Text>
                <View style={styles.itemMeta}>
                  {item.brand && (
                    <Text style={styles.itemBrand}>{item.brand}</Text>
                  )}
                  {item.partsStore && (
                    <Text style={styles.itemStore}>
                      {item.partsStore.companyName}
                    </Text>
                  )}
                </View>
              </View>
              <View style={styles.itemPricing}>
                <Text style={styles.itemQuantity}>x{item.quantity}</Text>
                <Text style={styles.itemPrice}>
                  {formatCurrency(item.totalPrice)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Totals */}
      <View style={styles.totalsCard}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Pecas:</Text>
          <Text style={styles.totalValue}>
            {formatCurrency(budget.partsTotal)}
          </Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Mao de Obra:</Text>
          <Text style={styles.totalValue}>
            {formatCurrency(budget.laborCost)}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.totalRow}>
          <Text style={styles.grandTotalLabel}>Total:</Text>
          <Text style={styles.grandTotalValue}>
            {formatCurrency(budget.totalAmount)}
          </Text>
        </View>
      </View>

      {/* Send timestamps */}
      {budget.sentAt && (
        <Text style={styles.timestampText}>
          Enviado em {formatDate(budget.sentAt)}
        </Text>
      )}
      {budget.respondedAt && (
        <Text style={styles.timestampText}>
          Respondido em {formatDate(budget.respondedAt)}
        </Text>
      )}

      {/* Send Button */}
      {canSend && (
        <TouchableOpacity
          style={styles.sendButton}
          onPress={handleSend}
          activeOpacity={0.7}
          disabled={sendMutation.isPending}
        >
          {sendMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="send-outline" size={22} color="#fff" />
              <Text style={styles.sendButtonText}>Enviar ao Cliente</Text>
            </>
          )}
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
  statusSection: {
    alignItems: 'center',
    marginBottom: 24,
    gap: 8,
  },
  statusBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  statusTextLarge: {
    fontSize: 16,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 13,
    color: '#94a3b8',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  cardBody: {
    padding: 16,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  infoValue: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '500',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1e293b',
  },
  itemMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  itemBrand: {
    fontSize: 12,
    color: '#94a3b8',
  },
  itemStore: {
    fontSize: 12,
    color: '#2563eb',
  },
  itemPricing: {
    alignItems: 'flex-end',
    gap: 2,
  },
  itemQuantity: {
    fontSize: 12,
    color: '#64748b',
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  totalsCard: {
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
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  totalLabel: {
    fontSize: 15,
    color: '#64748b',
  },
  totalValue: {
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 8,
  },
  grandTotalLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e293b',
  },
  grandTotalValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2563eb',
  },
  timestampText: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 4,
  },
  sendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
    marginTop: 16,
  },
  sendButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
