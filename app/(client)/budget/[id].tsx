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
}

interface ClientBudgetDetail {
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
  };
  shop: {
    companyName: string;
  };
  sentAt?: string;
  createdAt: string;
}

const BUDGET_STATUS: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  PENDING: { label: 'Pendente', color: '#f59e0b', bg: '#fef3c7', icon: 'time-outline' },
  SENT: { label: 'Aguardando Aprovacao', color: '#3b82f6', bg: '#dbeafe', icon: 'mail-outline' },
  APPROVED: { label: 'Aprovado', color: '#10b981', bg: '#d1fae5', icon: 'checkmark-circle-outline' },
  REJECTED: { label: 'Rejeitado', color: '#ef4444', bg: '#fee2e2', icon: 'close-circle-outline' },
};

export default function ClientBudgetDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: budget, isLoading } = useQuery<ClientBudgetDetail>({
    queryKey: ['client', 'budget', id],
    queryFn: async () => {
      const { data } = await api.get(`/api/budgets/${id}`);
      return data.data;
    },
    enabled: !!id,
  });

  const respondMutation = useMutation({
    mutationFn: async (approved: boolean) => {
      const { data } = await api.post(`/api/budgets/${id}/respond`, {
        approved,
      });
      return data.data;
    },
    onSuccess: (_, approved) => {
      queryClient.invalidateQueries({ queryKey: ['client', 'budget', id] });
      queryClient.invalidateQueries({ queryKey: ['client', 'dashboard'] });
      Toast.show({
        type: 'success',
        text1: approved ? 'Orcamento aprovado' : 'Orcamento rejeitado',
        text2: approved
          ? 'A oficina foi notificada da sua aprovacao.'
          : 'A oficina foi notificada da sua decisao.',
      });
    },
    onError: () => {
      Toast.show({
        type: 'error',
        text1: 'Erro',
        text2: 'Nao foi possivel responder ao orcamento.',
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

  function handleApprove() {
    Alert.alert(
      'Aprovar Orcamento',
      `Deseja aprovar o orcamento de ${formatCurrency(budget!.totalAmount)}?\n\nAo aprovar, a oficina dara inicio ao servico.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Aprovar',
          onPress: () => respondMutation.mutate(true),
        },
      ]
    );
  }

  function handleReject() {
    Alert.alert(
      'Rejeitar Orcamento',
      'Tem certeza que deseja rejeitar este orcamento?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Rejeitar',
          style: 'destructive',
          onPress: () => respondMutation.mutate(false),
        },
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
  const canRespond = budget.status === 'SENT';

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
      </View>

      {/* Shop Info */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="business-outline" size={20} color="#2563eb" />
          <Text style={styles.cardTitle}>{budget.shop.companyName}</Text>
        </View>
        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Veiculo:</Text>
            <Text style={styles.infoValue}>
              {budget.serviceOrder.vehicle.brand}{' '}
              {budget.serviceOrder.vehicle.model}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Placa:</Text>
            <Text style={styles.infoValue}>
              {budget.serviceOrder.vehicle.plate}
            </Text>
          </View>
        </View>
      </View>

      {/* Description */}
      {budget.serviceOrder.description && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="document-text-outline" size={20} color="#2563eb" />
            <Text style={styles.cardTitle}>Descricao do Servico</Text>
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.descriptionText}>
              {budget.serviceOrder.description}
            </Text>
          </View>
        </View>
      )}

      {/* Items */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="list-outline" size={20} color="#2563eb" />
          <Text style={styles.cardTitle}>
            Pecas e Servicos ({budget.items.length})
          </Text>
        </View>
        <View style={styles.cardBody}>
          {budget.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.partName}</Text>
                {item.brand && (
                  <Text style={styles.itemBrand}>Marca: {item.brand}</Text>
                )}
              </View>
              <View style={styles.itemPricing}>
                <Text style={styles.itemQuantity}>
                  {item.quantity} x {formatCurrency(item.unitPrice)}
                </Text>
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

      {budget.sentAt && (
        <Text style={styles.timestampText}>
          Recebido em {formatDate(budget.sentAt)}
        </Text>
      )}

      {/* Action Buttons */}
      {canRespond && (
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.approveButton}
            onPress={handleApprove}
            activeOpacity={0.7}
            disabled={respondMutation.isPending}
          >
            {respondMutation.isPending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={22}
                  color="#fff"
                />
                <Text style={styles.approveButtonText}>Aprovar</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rejectButton}
            onPress={handleReject}
            activeOpacity={0.7}
            disabled={respondMutation.isPending}
          >
            <Ionicons name="close-circle-outline" size={22} color="#ef4444" />
            <Text style={styles.rejectButtonText}>Rejeitar</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Approved / Rejected Confirmation */}
      {budget.status === 'APPROVED' && (
        <View style={styles.confirmationBanner}>
          <Ionicons name="checkmark-circle" size={24} color="#10b981" />
          <Text style={styles.confirmationText}>
            Voce aprovou este orcamento. A oficina esta trabalhando no seu veiculo.
          </Text>
        </View>
      )}

      {budget.status === 'REJECTED' && (
        <View style={[styles.confirmationBanner, styles.rejectedBanner]}>
          <Ionicons name="close-circle" size={24} color="#ef4444" />
          <Text style={[styles.confirmationText, styles.rejectedText]}>
            Voce rejeitou este orcamento.
          </Text>
        </View>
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
    gap: 6,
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
  descriptionText: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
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
  itemBrand: {
    fontSize: 12,
    color: '#94a3b8',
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
    marginBottom: 14,
  },
  actionsSection: {
    gap: 12,
    marginTop: 10,
  },
  approveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#10b981',
    borderRadius: 12,
    paddingVertical: 16,
  },
  approveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  rejectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  rejectButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ef4444',
  },
  confirmationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#d1fae5',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  rejectedBanner: {
    backgroundColor: '#fee2e2',
  },
  confirmationText: {
    flex: 1,
    fontSize: 14,
    color: '#065f46',
    lineHeight: 20,
  },
  rejectedText: {
    color: '#991b1b',
  },
});
