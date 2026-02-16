import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import api from '@/lib/api/client';

interface Client {
  id: string;
  name: string;
  email: string;
}

interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color?: string;
  owner: {
    id: string;
    name: string;
  };
}

export default function CreateServiceOrderScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [showVehiclePicker, setShowVehiclePicker] = useState(false);
  const [clientSearch, setClientSearch] = useState('');

  const { data: clients, isLoading: loadingClients } = useQuery<Client[]>({
    queryKey: ['shop', 'clients'],
    queryFn: async () => {
      const { data } = await api.get('/api/clients');
      return data.data;
    },
  });

  const { data: vehicles, isLoading: loadingVehicles } = useQuery<Vehicle[]>({
    queryKey: ['shop', 'vehicles', selectedClientId],
    queryFn: async () => {
      const { data } = await api.get(`/api/clients/${selectedClientId}/vehicles`);
      return data.data;
    },
    enabled: !!selectedClientId,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/api/service-orders', {
        vehicleId: selectedVehicleId,
        description,
      });
      return data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['shop', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['shop', 'dashboard'] });
      Toast.show({
        type: 'success',
        text1: 'Ordem criada',
        text2: 'A ordem de servico foi criada com sucesso.',
      });
      router.replace(`/(shop)/service-order/${data.id}`);
    },
    onError: () => {
      Toast.show({
        type: 'error',
        text1: 'Erro',
        text2: 'Nao foi possivel criar a ordem de servico.',
      });
    },
  });

  const selectedClient = clients?.find((c) => c.id === selectedClientId);
  const selectedVehicle = vehicles?.find((v) => v.id === selectedVehicleId);

  const filteredClients = clients?.filter(
    (c) =>
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.email.toLowerCase().includes(clientSearch.toLowerCase())
  );

  const canSubmit = selectedVehicleId && description.trim().length > 0;

  function handleSelectClient(clientId: string) {
    setSelectedClientId(clientId);
    setSelectedVehicleId(null);
    setShowClientPicker(false);
    setClientSearch('');
  }

  function handleSelectVehicle(vehicleId: string) {
    setSelectedVehicleId(vehicleId);
    setShowVehiclePicker(false);
  }

  function handleSubmit() {
    if (!canSubmit) return;
    createMutation.mutate();
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Client Selection */}
        <Text style={styles.label}>Cliente</Text>
        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => setShowClientPicker(!showClientPicker)}
          activeOpacity={0.7}
        >
          <Ionicons name="person-outline" size={20} color="#64748b" />
          <Text
            style={[
              styles.selectButtonText,
              selectedClient && styles.selectButtonTextSelected,
            ]}
          >
            {selectedClient ? selectedClient.name : 'Selecionar cliente'}
          </Text>
          <Ionicons
            name={showClientPicker ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#94a3b8"
          />
        </TouchableOpacity>

        {showClientPicker && (
          <View style={styles.pickerContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar cliente..."
              placeholderTextColor="#94a3b8"
              value={clientSearch}
              onChangeText={setClientSearch}
            />
            {loadingClients ? (
              <ActivityIndicator
                size="small"
                color="#2563eb"
                style={styles.pickerLoading}
              />
            ) : (
              (filteredClients ?? []).map((client) => (
                <TouchableOpacity
                  key={client.id}
                  style={[
                    styles.pickerItem,
                    client.id === selectedClientId && styles.pickerItemSelected,
                  ]}
                  onPress={() => handleSelectClient(client.id)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      client.id === selectedClientId &&
                        styles.pickerItemTextSelected,
                    ]}
                  >
                    {client.name}
                  </Text>
                  <Text style={styles.pickerItemSubtext}>{client.email}</Text>
                </TouchableOpacity>
              ))
            )}
            {!loadingClients && (filteredClients ?? []).length === 0 && (
              <Text style={styles.pickerEmpty}>Nenhum cliente encontrado</Text>
            )}
          </View>
        )}

        {/* Vehicle Selection */}
        <Text style={styles.label}>Veiculo</Text>
        <TouchableOpacity
          style={[
            styles.selectButton,
            !selectedClientId && styles.selectButtonDisabled,
          ]}
          onPress={() => {
            if (selectedClientId) setShowVehiclePicker(!showVehiclePicker);
          }}
          activeOpacity={selectedClientId ? 0.7 : 1}
        >
          <Ionicons name="car-outline" size={20} color="#64748b" />
          <Text
            style={[
              styles.selectButtonText,
              selectedVehicle && styles.selectButtonTextSelected,
            ]}
          >
            {selectedVehicle
              ? `${selectedVehicle.brand} ${selectedVehicle.model} - ${selectedVehicle.plate}`
              : selectedClientId
                ? 'Selecionar veiculo'
                : 'Selecione um cliente primeiro'}
          </Text>
          <Ionicons
            name={showVehiclePicker ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#94a3b8"
          />
        </TouchableOpacity>

        {showVehiclePicker && selectedClientId && (
          <View style={styles.pickerContainer}>
            {loadingVehicles ? (
              <ActivityIndicator
                size="small"
                color="#2563eb"
                style={styles.pickerLoading}
              />
            ) : (
              (vehicles ?? []).map((vehicle) => (
                <TouchableOpacity
                  key={vehicle.id}
                  style={[
                    styles.pickerItem,
                    vehicle.id === selectedVehicleId &&
                      styles.pickerItemSelected,
                  ]}
                  onPress={() => handleSelectVehicle(vehicle.id)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      vehicle.id === selectedVehicleId &&
                        styles.pickerItemTextSelected,
                    ]}
                  >
                    {vehicle.brand} {vehicle.model} ({vehicle.year})
                  </Text>
                  <Text style={styles.pickerItemSubtext}>
                    {vehicle.plate}
                    {vehicle.color ? ` - ${vehicle.color}` : ''}
                  </Text>
                </TouchableOpacity>
              ))
            )}
            {!loadingVehicles && (vehicles ?? []).length === 0 && (
              <Text style={styles.pickerEmpty}>
                Nenhum veiculo encontrado para este cliente
              </Text>
            )}
          </View>
        )}

        {/* Description */}
        <Text style={styles.label}>Descricao / Reclamacao</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Descreva o problema ou reclamacao do cliente..."
          placeholderTextColor="#94a3b8"
          multiline
          numberOfLines={5}
          textAlignVertical="top"
          value={description}
          onChangeText={setDescription}
        />

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          activeOpacity={0.7}
          disabled={!canSubmit || createMutation.isPending}
        >
          {createMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
              <Text style={styles.submitButtonText}>Criar Ordem de Servico</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
    marginTop: 20,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  selectButtonDisabled: {
    opacity: 0.6,
  },
  selectButtonText: {
    flex: 1,
    fontSize: 15,
    color: '#94a3b8',
  },
  selectButtonTextSelected: {
    color: '#1e293b',
    fontWeight: '500',
  },
  pickerContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginTop: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  searchInput: {
    padding: 14,
    fontSize: 15,
    color: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  pickerLoading: {
    padding: 20,
  },
  pickerItem: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  pickerItemSelected: {
    backgroundColor: '#eff6ff',
  },
  pickerItemText: {
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '500',
  },
  pickerItemTextSelected: {
    color: '#2563eb',
  },
  pickerItemSubtext: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  pickerEmpty: {
    padding: 20,
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
  },
  textArea: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#1e293b',
    minHeight: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
    marginTop: 32,
  },
  submitButtonDisabled: {
    backgroundColor: '#93c5fd',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
