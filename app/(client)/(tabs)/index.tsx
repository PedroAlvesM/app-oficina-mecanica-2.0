import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth/context';
import api from '@/lib/api/client';

interface Budget {
  id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  totalAmount: number;
  serviceOrder: {
    vehicle: {
      brand: string;
      model: string;
    };
  };
  createdAt: string;
}

interface ClientDashboardData {
  activeBudgets: number;
  budgets: Budget[];
}

const BUDGET_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: 'Pendente', color: '#f59e0b', bg: '#fef3c7' },
  APPROVED: { label: 'Aprovado', color: '#10b981', bg: '#d1fae5' },
  REJECTED: { label: 'Recusado', color: '#ef4444', bg: '#fee2e2' },
};

export default function ClientDashboard() {
  const { user } = useAuth();
  const router = useRouter();

  const { data, isLoading } = useQuery<ClientDashboardData>({
    queryKey: ['client', 'dashboard'],
    queryFn: async () => {
      const { data } = await api.get('/api/budgets/my');
      return data.data;
    },
  });

  function formatCurrency(value: number) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  function renderBudget({ item }: { item: Budget }) {
    const statusInfo = BUDGET_STATUS[item.status] || BUDGET_STATUS.PENDING;

    return (
      <TouchableOpacity style={styles.budgetCard} activeOpacity={0.7} onPress={() => router.push(`/(client)/budget/${item.id}`)}>
        <View style={styles.budgetHeader}>
          <Text style={styles.budgetVehicle}>
            {item.serviceOrder.vehicle.brand} {item.serviceOrder.vehicle.model}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
            <Text style={[styles.statusText, { color: statusInfo.color }]}>
              {statusInfo.label}
            </Text>
          </View>
        </View>
        <View style={styles.budgetFooter}>
          <Text style={styles.budgetAmount}>{formatCurrency(item.totalAmount)}</Text>
          <Text style={styles.budgetDate}>{formatDate(item.createdAt)}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.welcomeSection}>
        <Text style={styles.greeting}>Ola,</Text>
        <Text style={styles.userName}>{user?.name || 'Cliente'}</Text>
      </View>

      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <Ionicons name="document-text-outline" size={28} color="#2563eb" />
          <Text style={styles.statNumber}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#2563eb" />
            ) : (
              data?.activeBudgets ?? 0
            )}
          </Text>
          <Text style={styles.statLabel}>Orcamentos Ativos</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Orcamentos Recentes</Text>

      <FlatList
        data={data?.budgets ?? []}
        keyExtractor={(item) => item.id}
        renderItem={renderBudget}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color="#2563eb" />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={48} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>Nenhum orcamento ainda</Text>
              <Text style={styles.emptySubtitle}>
                Seus orcamentos da oficina aparecerão aqui.
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  welcomeSection: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 16,
    color: '#64748b',
  },
  userName: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 2,
  },
  statsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statItem: {
    alignItems: 'center',
    gap: 6,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1e293b',
  },
  statLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 14,
  },
  listContent: {
    gap: 12,
    paddingBottom: 20,
  },
  budgetCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  budgetVehicle: {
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
  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  budgetAmount: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2563eb',
  },
  budgetDate: {
    fontSize: 13,
    color: '#94a3b8',
  },
  centered: {
    paddingVertical: 40,
    alignItems: 'center',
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
