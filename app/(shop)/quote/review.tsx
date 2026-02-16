import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import api from '@/lib/api/client';

interface Part {
  id: string;
  name: string;
  quantity: number;
  description: string;
}

export default function QuoteReviewScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { serviceOrderId, extractedParts } = useLocalSearchParams<{
    serviceOrderId: string;
    extractedParts?: string;
  }>();

  const [parts, setParts] = useState<Part[]>([]);

  useEffect(() => {
    if (extractedParts) {
      try {
        const parsed = JSON.parse(extractedParts);
        setParts(
          parsed.map((p: Partial<Part>, index: number) => ({
            id: p.id || `part-${index}`,
            name: p.name || '',
            quantity: p.quantity || 1,
            description: p.description || '',
          }))
        );
      } catch {
        setParts([]);
      }
    }
  }, [extractedParts]);

  const sendMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(
        `/api/service-orders/${serviceOrderId}/quote-request`,
        {
          parts: parts.map((p) => ({
            name: p.name,
            quantity: p.quantity,
            description: p.description,
          })),
        }
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['shop', 'service-order', serviceOrderId],
      });
      Toast.show({
        type: 'success',
        text1: 'Cotacao enviada',
        text2: 'A cotacao foi enviada para as lojas de pecas.',
      });
      router.replace(`/(shop)/service-order/${serviceOrderId}`);
    },
    onError: () => {
      Toast.show({
        type: 'error',
        text1: 'Erro',
        text2: 'Nao foi possivel enviar a cotacao.',
      });
    },
  });

  function addPart() {
    setParts((prev) => [
      ...prev,
      {
        id: `part-new-${Date.now()}`,
        name: '',
        quantity: 1,
        description: '',
      },
    ]);
  }

  function removePart(id: string) {
    Alert.alert('Remover Peca', 'Tem certeza que deseja remover esta peca?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => setParts((prev) => prev.filter((p) => p.id !== id)),
      },
    ]);
  }

  function updatePart(id: string, field: keyof Part, value: string | number) {
    setParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  }

  const canSubmit = parts.length > 0 && parts.every((p) => p.name.trim().length > 0);

  function handleSubmit() {
    if (!canSubmit) return;

    Alert.alert(
      'Enviar Cotacao',
      `Deseja enviar a cotacao com ${parts.length} peca(s) para as lojas de pecas?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Enviar', onPress: () => sendMutation.mutate() },
      ]
    );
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
        <Text style={styles.sectionTitle}>
          Pecas para Cotacao ({parts.length})
        </Text>
        <Text style={styles.sectionSubtitle}>
          Revise e edite as pecas identificadas antes de enviar para as lojas.
        </Text>

        {parts.map((part, index) => (
          <View key={part.id} style={styles.partCard}>
            <View style={styles.partHeader}>
              <Text style={styles.partIndex}>Peca {index + 1}</Text>
              <TouchableOpacity
                onPress={() => removePart(part.id)}
                activeOpacity={0.7}
              >
                <Ionicons name="trash-outline" size={20} color="#ef4444" />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Nome da Peca</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Pastilha de freio dianteira"
              placeholderTextColor="#94a3b8"
              value={part.name}
              onChangeText={(text) => updatePart(part.id, 'name', text)}
            />

            <View style={styles.row}>
              <View style={styles.quantityField}>
                <Text style={styles.fieldLabel}>Qtd</Text>
                <View style={styles.quantityControl}>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={() =>
                      updatePart(
                        part.id,
                        'quantity',
                        Math.max(1, part.quantity - 1)
                      )
                    }
                    activeOpacity={0.7}
                  >
                    <Ionicons name="remove" size={18} color="#2563eb" />
                  </TouchableOpacity>
                  <Text style={styles.quantityValue}>{part.quantity}</Text>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={() =>
                      updatePart(part.id, 'quantity', part.quantity + 1)
                    }
                    activeOpacity={0.7}
                  >
                    <Ionicons name="add" size={18} color="#2563eb" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.descriptionField}>
                <Text style={styles.fieldLabel}>Descricao (opcional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Detalhes adicionais..."
                  placeholderTextColor="#94a3b8"
                  value={part.description}
                  onChangeText={(text) =>
                    updatePart(part.id, 'description', text)
                  }
                />
              </View>
            </View>
          </View>
        ))}

        {/* Add Part Button */}
        <TouchableOpacity
          style={styles.addButton}
          onPress={addPart}
          activeOpacity={0.7}
        >
          <Ionicons name="add-circle-outline" size={22} color="#2563eb" />
          <Text style={styles.addButtonText}>Adicionar Peca</Text>
        </TouchableOpacity>

        {/* Submit Button */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            !canSubmit && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          activeOpacity={0.7}
          disabled={!canSubmit || sendMutation.isPending}
        >
          {sendMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="send-outline" size={22} color="#fff" />
              <Text style={styles.submitButtonText}>Enviar Cotacao</Text>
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
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 20,
    lineHeight: 20,
  },
  partCard: {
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
  partHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  partIndex: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  quantityField: {
    width: 100,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  quantityButton: {
    width: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityValue: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  descriptionField: {
    flex: 1,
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
    marginBottom: 24,
  },
  addButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2563eb',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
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
