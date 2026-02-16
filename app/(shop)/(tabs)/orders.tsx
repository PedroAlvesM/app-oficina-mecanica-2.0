import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api/client';

interface ServiceOrder {
  id: string;
  status: 'PENDING' | 'DIAGNOSING' | 'QUOTED' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  vehicle: {
    brand: string;
    model: string;
    plate: string;
  };
  client: {
    name: string;
  };
  createdAt: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: 'Pendente', color: '#f59e0b', bg: '#fef3c7' },
  DIAGNOSING: { label: 'Diagnosticando', color: '#8b5cf6', bg: '#ede9fe' },
  QUOTED: { label: 'Orcado', color: '#3b82f6', bg: '#dbeafe' },
  APPROVED: { label: 'Aprovado', color: '#10b981', bg: '#d1fae5' },
  IN_PROGRESS: { label: 'Em andamento', color: '#f97316', bg: '#ffedd5' },
  COMPLETED: { label: 'Concluido', color: '#6b7280', bg: '#f3f4f6' },
  CANCELLED: { label: 'Cancelado', color: '#ef4444', bg: '#fee2e2' },
};

export default function OrdersScreen() {
  const router = useRouter();
  const { data: orders, isLoading, refetch } = useQuery<ServiceOrder[]>({
    queryKey: ['shop', 'orders'],
    queryFn: async () => {
      const { data } = await api.get('/api/service-orders');
      return data.data;
    },
  });

  function formatDate(dateStr: string) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function renderOrder({ item }: { item: ServiceOrder }) {
    const statusInfo = STATUS_CONFIG[item.status] || STATUS_CONFIG.PENDING;

    return (
      <TouchableOpacity style={styles.orderCard} activeOpacity={0.7} onPress={() => router.push(`/(shop)/service-order/${item.id}`)}>
        <View style={styles.orderHeader}>
          <View style={styles.vehicleInfo}>
            <Ionicons name="car-outline" size={20} color="#2563eb" />
            <Text style={styles.vehicleText}>
              {item.vehicle.brand} {item.vehicle.model}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
            <Text style={[styles.statusText, { color: statusInfo.color }]}>
              {statusInfo.label}
            </Text>
          </View>
        </View>

        <View style={styles.orderDetails}>
          <Text style={styles.plateText}>{item.vehicle.plate}</Text>
          <Text style={styles.clientText}>{item.client.name}</Text>
        </View>

        <View style={styles.orderFooter}>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
          <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
        </View>
      </TouchableOpacity>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={orders ?? []}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onRefresh={refetch}
        refreshing={isLoading}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={48} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>Nenhuma ordem encontrada</Text>
            <Text style={styles.emptySubtitle}>
              Suas ordens de servico aparecerão aqui.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  vehicleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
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
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  plateText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  clientText: {
    fontSize: 14,
    color: '#64748b',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  dateText: {
    fontSize: 13,
    color: '#94a3b8',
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
});
