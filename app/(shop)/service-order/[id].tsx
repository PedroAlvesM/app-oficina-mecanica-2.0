import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api/client';

interface Video {
  id: string;
  status: 'UPLOADING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
}

interface QuoteRequest {
  id: string;
  status: 'PENDING' | 'SENT' | 'RESPONDED';
}

interface Budget {
  id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  totalAmount: number;
}

interface ServiceOrderDetail {
  id: string;
  status: 'PENDING' | 'DIAGNOSING' | 'QUOTED' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  description: string;
  vehicle: {
    id: string;
    brand: string;
    model: string;
    year: number;
    plate: string;
    color?: string;
  };
  client: {
    id: string;
    name: string;
    email: string;
    phone?: string;
  };
  videos: Video[];
  quoteRequest?: QuoteRequest;
  budget?: Budget;
  createdAt: string;
  updatedAt: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  PENDING: { label: 'Pendente', color: '#f59e0b', bg: '#fef3c7', icon: 'time-outline' },
  DIAGNOSING: { label: 'Diagnosticando', color: '#8b5cf6', bg: '#ede9fe', icon: 'search-outline' },
  QUOTED: { label: 'Orcado', color: '#3b82f6', bg: '#dbeafe', icon: 'pricetag-outline' },
  APPROVED: { label: 'Aprovado', color: '#10b981', bg: '#d1fae5', icon: 'checkmark-circle-outline' },
  IN_PROGRESS: { label: 'Em andamento', color: '#f97316', bg: '#ffedd5', icon: 'construct-outline' },
  COMPLETED: { label: 'Concluido', color: '#6b7280', bg: '#f3f4f6', icon: 'checkmark-done-outline' },
  CANCELLED: { label: 'Cancelado', color: '#ef4444', bg: '#fee2e2', icon: 'close-circle-outline' },
};

const VIDEO_STATUS: Record<string, { label: string; color: string }> = {
  UPLOADING: { label: 'Enviando', color: '#f59e0b' },
  PROCESSING: { label: 'Processando', color: '#8b5cf6' },
  COMPLETED: { label: 'Concluido', color: '#10b981' },
  FAILED: { label: 'Falhou', color: '#ef4444' },
};

export default function ServiceOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { data: order, isLoading } = useQuery<ServiceOrderDetail>({
    queryKey: ['shop', 'service-order', id],
    queryFn: async () => {
      const { data } = await api.get(`/api/service-orders/${id}`);
      return data.data;
    },
    enabled: !!id,
  });

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatCurrency(value: number) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  }

  if (isLoading || !order) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const statusInfo = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;
  const showRecordVideo = ['PENDING', 'DIAGNOSING'].includes(order.status);
  const showCreateQuote =
    order.status === 'DIAGNOSING' &&
    order.videos.some((v) => v.status === 'COMPLETED') &&
    !order.quoteRequest;
  const showViewQuote = !!order.quoteRequest;
  const showCreateBudget =
    order.quoteRequest?.status === 'RESPONDED' && !order.budget;
  const showViewBudget = !!order.budget;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Status Badge */}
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
        <Text style={styles.dateText}>Criada em {formatDate(order.createdAt)}</Text>
      </View>

      {/* Vehicle Info Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="car-outline" size={20} color="#2563eb" />
          <Text style={styles.cardTitle}>Veiculo</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.vehicleName}>
            {order.vehicle.brand} {order.vehicle.model} ({order.vehicle.year})
          </Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Placa:</Text>
            <Text style={styles.detailValue}>{order.vehicle.plate}</Text>
          </View>
          {order.vehicle.color && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Cor:</Text>
              <Text style={styles.detailValue}>{order.vehicle.color}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Client Info Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="person-outline" size={20} color="#2563eb" />
          <Text style={styles.cardTitle}>Cliente</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.clientName}>{order.client.name}</Text>
          <Text style={styles.clientDetail}>{order.client.email}</Text>
          {order.client.phone && (
            <Text style={styles.clientDetail}>{order.client.phone}</Text>
          )}
        </View>
      </View>

      {/* Description Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="document-text-outline" size={20} color="#2563eb" />
          <Text style={styles.cardTitle}>Descricao</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.descriptionText}>{order.description}</Text>
        </View>
      </View>

      {/* Videos Section */}
      {order.videos.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="videocam-outline" size={20} color="#2563eb" />
            <Text style={styles.cardTitle}>Videos ({order.videos.length})</Text>
          </View>
          <View style={styles.cardBody}>
            {order.videos.map((video, index) => {
              const videoStatus = VIDEO_STATUS[video.status] || VIDEO_STATUS.PROCESSING;
              return (
                <View key={video.id} style={styles.videoItem}>
                  <View style={styles.videoInfo}>
                    <Ionicons name="film-outline" size={18} color="#64748b" />
                    <Text style={styles.videoLabel}>Video {index + 1}</Text>
                  </View>
                  <Text
                    style={[styles.videoStatus, { color: videoStatus.color }]}
                  >
                    {videoStatus.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Quote Request Status */}
      {order.quoteRequest && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="pricetags-outline" size={20} color="#2563eb" />
            <Text style={styles.cardTitle}>Cotacao</Text>
          </View>
          <View style={styles.cardBody}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status:</Text>
              <Text style={styles.detailValue}>
                {order.quoteRequest.status === 'PENDING'
                  ? 'Pendente'
                  : order.quoteRequest.status === 'SENT'
                    ? 'Enviada'
                    : 'Respondida'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Budget Status */}
      {order.budget && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="calculator-outline" size={20} color="#2563eb" />
            <Text style={styles.cardTitle}>Orcamento</Text>
          </View>
          <View style={styles.cardBody}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Valor Total:</Text>
              <Text style={styles.detailValueBold}>
                {formatCurrency(order.budget.totalAmount)}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status:</Text>
              <Text style={styles.detailValue}>
                {order.budget.status === 'PENDING'
                  ? 'Pendente'
                  : order.budget.status === 'APPROVED'
                    ? 'Aprovado'
                    : 'Rejeitado'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionsSection}>
        {showRecordVideo && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#ec4899' }]}
            onPress={() =>
              router.push(`/(shop)/video/record?serviceOrderId=${id}`)
            }
            activeOpacity={0.7}
          >
            <Ionicons name="videocam" size={22} color="#fff" />
            <Text style={styles.actionButtonText}>Gravar Video</Text>
          </TouchableOpacity>
        )}

        {showViewQuote && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#3b82f6' }]}
            onPress={() =>
              router.push(
                `/(shop)/quote/responses?serviceOrderId=${id}&quoteRequestId=${order.quoteRequest!.id}`
              )
            }
            activeOpacity={0.7}
          >
            <Ionicons name="pricetags" size={22} color="#fff" />
            <Text style={styles.actionButtonText}>Ver Cotacao</Text>
          </TouchableOpacity>
        )}

        {showCreateQuote && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#8b5cf6' }]}
            onPress={() =>
              router.push(`/(shop)/quote/review?serviceOrderId=${id}`)
            }
            activeOpacity={0.7}
          >
            <Ionicons name="create" size={22} color="#fff" />
            <Text style={styles.actionButtonText}>Criar Cotacao</Text>
          </TouchableOpacity>
        )}

        {showCreateBudget && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#10b981' }]}
            onPress={() =>
              router.push(
                `/(shop)/budget/create?serviceOrderId=${id}&quoteRequestId=${order.quoteRequest!.id}`
              )
            }
            activeOpacity={0.7}
          >
            <Ionicons name="calculator" size={22} color="#fff" />
            <Text style={styles.actionButtonText}>Criar Orcamento</Text>
          </TouchableOpacity>
        )}

        {showViewBudget && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#2563eb' }]}
            onPress={() =>
              router.push(`/(shop)/budget/${order.budget!.id}`)
            }
            activeOpacity={0.7}
          >
            <Ionicons name="document-text" size={22} color="#fff" />
            <Text style={styles.actionButtonText}>Ver Orcamento</Text>
          </TouchableOpacity>
        )}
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
    gap: 6,
  },
  vehicleName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  clientDetail: {
    fontSize: 14,
    color: '#64748b',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  detailValue: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '500',
  },
  detailValueBold: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '700',
  },
  descriptionText: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
  },
  videoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  videoInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  videoLabel: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '500',
  },
  videoStatus: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionsSection: {
    marginTop: 10,
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 12,
    paddingVertical: 16,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
