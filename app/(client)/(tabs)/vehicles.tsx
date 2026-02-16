import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api/client';

interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color?: string;
}

export default function VehiclesScreen() {
  const router = useRouter();
  const { data: vehicles, isLoading, refetch } = useQuery<Vehicle[]>({
    queryKey: ['client', 'vehicles'],
    queryFn: async () => {
      const { data } = await api.get('/api/vehicles/my');
      return data.data;
    },
  });

  function renderVehicle({ item }: { item: Vehicle }) {
    return (
      <TouchableOpacity style={styles.vehicleCard} activeOpacity={0.7}>
        <View style={styles.vehicleIcon}>
          <Ionicons name="car-sport-outline" size={28} color="#2563eb" />
        </View>
        <View style={styles.vehicleInfo}>
          <Text style={styles.vehicleName}>
            {item.brand} {item.model}
          </Text>
          <View style={styles.vehicleDetails}>
            <Text style={styles.vehiclePlate}>{item.plate}</Text>
            <Text style={styles.vehicleYear}>{item.year}</Text>
            {item.color && <Text style={styles.vehicleColor}>{item.color}</Text>}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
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
        data={vehicles ?? []}
        keyExtractor={(item) => item.id}
        renderItem={renderVehicle}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onRefresh={refetch}
        refreshing={isLoading}
        ListHeaderComponent={
          <TouchableOpacity style={styles.addButton} activeOpacity={0.7} onPress={() => router.push('/(client)/vehicle/add')}>
            <Ionicons name="add-circle-outline" size={22} color="#2563eb" />
            <Text style={styles.addButtonText}>Adicionar Veiculo</Text>
          </TouchableOpacity>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="car-outline" size={48} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>Nenhum veiculo cadastrado</Text>
            <Text style={styles.emptySubtitle}>
              Adicione seu primeiro veiculo para comecar.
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
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#dbeafe',
    borderRadius: 12,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderStyle: 'dashed',
    marginBottom: 4,
  },
  addButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2563eb',
  },
  vehicleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  vehicleIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleInfo: {
    flex: 1,
    gap: 4,
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  vehicleDetails: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  vehiclePlate: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  vehicleYear: {
    fontSize: 13,
    color: '#94a3b8',
  },
  vehicleColor: {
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
