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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import api from '@/lib/api/client';

interface VehicleForm {
  brand: string;
  model: string;
  year: string;
  licensePlate: string;
  color: string;
  vin: string;
}

export default function AddVehicleScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<VehicleForm>({
    brand: '',
    model: '',
    year: '',
    licensePlate: '',
    color: '',
    vin: '',
  });

  const [errors, setErrors] = useState<Partial<VehicleForm>>({});

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/api/vehicles', {
        brand: form.brand.trim(),
        model: form.model.trim(),
        year: parseInt(form.year, 10),
        licensePlate: form.licensePlate.trim().toUpperCase(),
        color: form.color.trim() || undefined,
        vin: form.vin.trim() || undefined,
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', 'vehicles'] });
      Toast.show({
        type: 'success',
        text1: 'Veiculo adicionado',
        text2: 'Seu veiculo foi cadastrado com sucesso.',
      });
      router.back();
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        'Nao foi possivel adicionar o veiculo.';
      Toast.show({
        type: 'error',
        text1: 'Erro',
        text2: message,
      });
    },
  });

  function updateField(field: keyof VehicleForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function validate(): boolean {
    const newErrors: Partial<VehicleForm> = {};

    if (!form.brand.trim()) newErrors.brand = 'Marca e obrigatoria';
    if (!form.model.trim()) newErrors.model = 'Modelo e obrigatorio';
    if (!form.year.trim()) {
      newErrors.year = 'Ano e obrigatorio';
    } else {
      const yearNum = parseInt(form.year, 10);
      if (isNaN(yearNum) || yearNum < 1900 || yearNum > new Date().getFullYear() + 1) {
        newErrors.year = 'Ano invalido';
      }
    }
    if (!form.licensePlate.trim()) {
      newErrors.licensePlate = 'Placa e obrigatoria';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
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
        <View style={styles.iconSection}>
          <View style={styles.iconContainer}>
            <Ionicons name="car-sport-outline" size={40} color="#2563eb" />
          </View>
          <Text style={styles.title}>Novo Veiculo</Text>
          <Text style={styles.subtitle}>
            Preencha os dados do seu veiculo para cadastra-lo.
          </Text>
        </View>

        {/* Brand */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>
            Marca <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, errors.brand && styles.inputError]}
            placeholder="Ex: Volkswagen"
            placeholderTextColor="#94a3b8"
            value={form.brand}
            onChangeText={(v) => updateField('brand', v)}
            autoCapitalize="words"
          />
          {errors.brand && (
            <Text style={styles.errorText}>{errors.brand}</Text>
          )}
        </View>

        {/* Model */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>
            Modelo <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, errors.model && styles.inputError]}
            placeholder="Ex: Golf GTI"
            placeholderTextColor="#94a3b8"
            value={form.model}
            onChangeText={(v) => updateField('model', v)}
            autoCapitalize="words"
          />
          {errors.model && (
            <Text style={styles.errorText}>{errors.model}</Text>
          )}
        </View>

        {/* Year + License Plate Row */}
        <View style={styles.row}>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>
              Ano <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, errors.year && styles.inputError]}
              placeholder="2024"
              placeholderTextColor="#94a3b8"
              value={form.year}
              onChangeText={(v) => updateField('year', v)}
              keyboardType="number-pad"
              maxLength={4}
            />
            {errors.year && (
              <Text style={styles.errorText}>{errors.year}</Text>
            )}
          </View>

          <View style={[styles.fieldGroup, { flex: 1.5 }]}>
            <Text style={styles.label}>
              Placa <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, errors.licensePlate && styles.inputError]}
              placeholder="ABC-1D23"
              placeholderTextColor="#94a3b8"
              value={form.licensePlate}
              onChangeText={(v) => updateField('licensePlate', v)}
              autoCapitalize="characters"
              maxLength={8}
            />
            {errors.licensePlate && (
              <Text style={styles.errorText}>{errors.licensePlate}</Text>
            )}
          </View>
        </View>

        {/* Color */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Cor</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Prata"
            placeholderTextColor="#94a3b8"
            value={form.color}
            onChangeText={(v) => updateField('color', v)}
            autoCapitalize="words"
          />
        </View>

        {/* VIN */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Chassi (VIN)</Text>
          <TextInput
            style={styles.input}
            placeholder="Numero do chassi (opcional)"
            placeholderTextColor="#94a3b8"
            value={form.vin}
            onChangeText={(v) => updateField('vin', v)}
            autoCapitalize="characters"
            maxLength={17}
          />
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          activeOpacity={0.7}
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
              <Text style={styles.submitButtonText}>Cadastrar Veiculo</Text>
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
  iconSection: {
    alignItems: 'center',
    marginBottom: 28,
    marginTop: 8,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  required: {
    color: '#ef4444',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  inputError: {
    borderColor: '#ef4444',
  },
  errorText: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 4,
    marginLeft: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
    marginTop: 16,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
