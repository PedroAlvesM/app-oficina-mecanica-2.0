import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth/context';
import api from '@/lib/api/client';

interface DashboardStats {
  totalOrders: number;
  pendingQuotes: number;
  completedToday: number;
}

export default function ShopDashboard() {
  const { user } = useAuth();
  const router = useRouter();

  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['shop', 'dashboard'],
    queryFn: async () => {
      const { data } = await api.get('/api/service-orders/stats');
      return data.data;
    },
  });

  const shopName = user?.shopProfile?.companyName || user?.name || 'Oficina';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.welcomeSection}>
        <Text style={styles.greeting}>Bem-vindo,</Text>
        <Text style={styles.shopName}>{shopName}</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Ionicons name="document-text-outline" size={28} color="#2563eb" />
          <Text style={styles.statNumber}>
            {isLoading ? <ActivityIndicator size="small" color="#2563eb" /> : (stats?.totalOrders ?? 0)}
          </Text>
          <Text style={styles.statLabel}>Total de Ordens</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="time-outline" size={28} color="#f59e0b" />
          <Text style={styles.statNumber}>
            {isLoading ? <ActivityIndicator size="small" color="#f59e0b" /> : (stats?.pendingQuotes ?? 0)}
          </Text>
          <Text style={styles.statLabel}>Orcamentos Pendentes</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="checkmark-circle-outline" size={28} color="#10b981" />
          <Text style={styles.statNumber}>
            {isLoading ? <ActivityIndicator size="small" color="#10b981" /> : (stats?.completedToday ?? 0)}
          </Text>
          <Text style={styles.statLabel}>Concluidas Hoje</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Acoes Rapidas</Text>

      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.actionButton} activeOpacity={0.7} onPress={() => router.push('/(shop)/service-order/create')}>
          <View style={[styles.actionIcon, { backgroundColor: '#dbeafe' }]}>
            <Ionicons name="add-circle-outline" size={28} color="#2563eb" />
          </View>
          <Text style={styles.actionText}>Nova Ordem</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} activeOpacity={0.7} onPress={() => router.push('/(shop)/video/record')}>
          <View style={[styles.actionIcon, { backgroundColor: '#fce7f3' }]}>
            <Ionicons name="videocam-outline" size={28} color="#ec4899" />
          </View>
          <Text style={styles.actionText}>Gravar Video</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} activeOpacity={0.7} onPress={() => router.push('/(shop)/(tabs)/orders')}>
          <View style={[styles.actionIcon, { backgroundColor: '#d1fae5' }]}>
            <Ionicons name="calculator-outline" size={28} color="#10b981" />
          </View>
          <Text style={styles.actionText}>Criar Orcamento</Text>
        </TouchableOpacity>
      </View>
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
  welcomeSection: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 16,
    color: '#64748b',
  },
  shopName: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e293b',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  actionIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'center',
  },
});
