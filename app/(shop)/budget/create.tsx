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
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import api from '@/lib/api/client';

interface ResponseItem {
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
  status: string;
  items: ResponseItem[];
}

interface SelectedItem {
  partName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  brand?: string;
  storeId: string;
  storeName: string;
  responseItemId: string;
}

export default function CreateBudgetScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { serviceOrderId, quoteRequestId } = useLocalSearchParams<{
    serviceOrderId: string;
    quoteRequestId: string;
  }>();

  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [laborCost, setLaborCost] = useState('');

  const { data: responses, isLoading } = useQuery<QuoteResponse[]>({
    queryKey: ['shop', 'quote-responses', quoteRequestId],
    queryFn: async () => {
      const { data } = await api.get(
        `/api/quote-requests/${quoteRequestId}/responses`
      );
      return data.data;
    },
    enabled: !!quoteRequestId,
  });

  // Build a map of part name -> cheapest available option from all stores
  useEffect(() => {
    if (!responses) return;

    const partMap = new Map<string, SelectedItem>();

    for (const response of responses) {
      if (response.status !== 'RESPONDED') continue;
      for (const item of response.items) {
        if (!item.available) continue;

        const existing = partMap.get(item.partName);
        if (!existing || item.unitPrice < existing.unitPrice) {
          partMap.set(item.partName, {
            partName: item.partName,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            brand: item.brand,
            storeId: response.partsStore.id,
            storeName: response.partsStore.companyName,
            responseItemId: item.id,
          });
        }
      }
    }

    setSelectedItems(Array.from(partMap.values()));
  }, [responses]);

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(
        `/api/service-orders/${serviceOrderId}/budget`,
        {
          items: selectedItems.map((item) => ({
            partName: item.partName,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            brand: item.brand,
            storeId: item.storeId,
            responseItemId: item.responseItemId,
          })),
          laborCost: parseCurrency(laborCost),
        }
      );
      return data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['shop', 'service-order', serviceOrderId],
      });
      Toast.show({
        type: 'success',
        text1: 'Orcamento criado',
        text2: 'O orcamento foi criado com sucesso.',
      });
      router.replace(`/(shop)/budget/${data.id}`);
    },
    onError: () => {
      Toast.show({
        type: 'error',
        text1: 'Erro',
        text2: 'Nao foi possivel criar o orcamento.',
      });
    },
  });

  function formatCurrency(value: number) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  }

  function parseCurrency(value: string) {
    const cleaned = value.replace(/[^\d,]/g, '').replace(',', '.');
    return parseFloat(cleaned) || 0;
  }

  function selectItemFromStore(
    partName: string,
    item: ResponseItem,
    response: QuoteResponse
  ) {
    setSelectedItems((prev) =>
      prev.map((si) =>
        si.partName === partName
          ? {
              ...si,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
              brand: item.brand,
              storeId: response.partsStore.id,
              storeName: response.partsStore.companyName,
              responseItemId: item.id,
            }
          : si
      )
    );
  }

  const partsTotal = selectedItems.reduce(
    (sum, item) => sum + item.totalPrice,
    0
  );
  const labor = parseCurrency(laborCost);
  const grandTotal = partsTotal + labor;

  // Get all available options per part from all stores
  function getOptionsForPart(partName: string) {
    const options: Array<{
      item: ResponseItem;
      response: QuoteResponse;
    }> = [];

    for (const response of responses ?? []) {
      if (response.status !== 'RESPONDED') continue;
      for (const item of response.items) {
        if (item.partName === partName && item.available) {
          options.push({ item, response });
        }
      }
    }

    return options.sort((a, b) => a.item.unitPrice - b.item.unitPrice);
  }

  function handleSubmit() {
    if (selectedItems.length === 0) return;

    Alert.alert(
      'Criar Orcamento',
      `Total: ${formatCurrency(grandTotal)}\n\nDeseja criar este orcamento?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Criar', onPress: () => createMutation.mutate() },
      ]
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.sectionTitle}>Selecao de Pecas</Text>
        <Text style={styles.sectionSubtitle}>
          Selecione o melhor preco por peca de cada fornecedor.
        </Text>

        {selectedItems.map((selectedItem) => {
          const options = getOptionsForPart(selectedItem.partName);

          return (
            <View key={selectedItem.partName} style={styles.partCard}>
              <Text style={styles.partName}>{selectedItem.partName}</Text>
              <Text style={styles.partQuantity}>
                Quantidade: {selectedItem.quantity}
              </Text>

              {options.map(({ item, response }) => {
                const isSelected =
                  selectedItem.responseItemId === item.id;

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.optionRow,
                      isSelected && styles.optionRowSelected,
                    ]}
                    onPress={() =>
                      selectItemFromStore(
                        selectedItem.partName,
                        item,
                        response
                      )
                    }
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.radioOuter,
                        isSelected && styles.radioOuterSelected,
                      ]}
                    >
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                    <View style={styles.optionInfo}>
                      <Text style={styles.optionStore}>
                        {response.partsStore.companyName}
                      </Text>
                      {item.brand && (
                        <Text style={styles.optionBrand}>{item.brand}</Text>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.optionPrice,
                        isSelected && styles.optionPriceSelected,
                      ]}
                    >
                      {formatCurrency(item.unitPrice)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          );
        })}

        {/* Labor Cost */}
        <View style={styles.laborSection}>
          <Text style={styles.laborTitle}>Mao de Obra</Text>
          <TextInput
            style={styles.laborInput}
            placeholder="R$ 0,00"
            placeholderTextColor="#94a3b8"
            keyboardType="numeric"
            value={laborCost}
            onChangeText={setLaborCost}
          />
        </View>

        {/* Total Preview */}
        <View style={styles.totalSection}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Pecas:</Text>
            <Text style={styles.totalValue}>{formatCurrency(partsTotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Mao de Obra:</Text>
            <Text style={styles.totalValue}>{formatCurrency(labor)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.grandTotalLabel}>Total:</Text>
            <Text style={styles.grandTotalValue}>
              {formatCurrency(grandTotal)}
            </Text>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            selectedItems.length === 0 && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          activeOpacity={0.7}
          disabled={selectedItems.length === 0 || createMutation.isPending}
        >
          {createMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="calculator-outline" size={22} color="#fff" />
              <Text style={styles.submitButtonText}>Criar Orcamento</Text>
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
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
  partName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  partQuantity: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 12,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 8,
    gap: 12,
  },
  optionRowSelected: {
    borderColor: '#2563eb',
    backgroundColor: '#eff6ff',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#2563eb',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2563eb',
  },
  optionInfo: {
    flex: 1,
    gap: 2,
  },
  optionStore: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e293b',
  },
  optionBrand: {
    fontSize: 12,
    color: '#94a3b8',
  },
  optionPrice: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  optionPriceSelected: {
    color: '#2563eb',
  },
  laborSection: {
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
  laborTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 10,
  },
  laborInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 14,
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    textAlign: 'center',
  },
  totalSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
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
    fontSize: 20,
    fontWeight: '700',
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
