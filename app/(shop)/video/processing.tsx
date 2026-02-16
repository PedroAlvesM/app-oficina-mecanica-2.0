import { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api from '@/lib/api/client';
import { useFocusEffect } from '@react-navigation/native';

interface ExtractedPart {
  id: string;
  name: string;
  quantity: number;
  description?: string;
}

interface VideoStatus {
  status: 'UPLOADING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  extractedParts?: ExtractedPart[];
  errorMessage?: string;
}

const STATUS_MESSAGES: Record<string, string> = {
  UPLOADING: 'Enviando video para o servidor...',
  PROCESSING: 'A IA esta analisando o video e identificando as pecas...',
  COMPLETED: 'Analise concluida! Pecas identificadas.',
  FAILED: 'Ocorreu um erro ao processar o video.',
};

export default function ProcessingVideoScreen() {
  const router = useRouter();
  const { videoId, serviceOrderId } = useLocalSearchParams<{
    videoId: string;
    serviceOrderId: string;
  }>();

  const [videoStatus, setVideoStatus] = useState<VideoStatus>({
    status: 'PROCESSING',
  });
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (videoStatus.status === 'PROCESSING' || videoStatus.status === 'UPLOADING') {
      const spin = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      spin.start();
      return () => spin.stop();
    }
  }, [videoStatus.status]);

  const spinInterpolation = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  async function pollStatus() {
    try {
      const { data } = await api.get(`/api/videos/${videoId}/status`);
      const status = data.data as VideoStatus;
      setVideoStatus(status);

      if (status.status === 'COMPLETED' || status.status === 'FAILED') {
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
      }
    } catch {
      // Continue polling on error
    }
  }

  useFocusEffect(
    useCallback(() => {
      if (videoId) {
        pollStatus();
        pollingRef.current = setInterval(pollStatus, 3000);
      }

      return () => {
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
      };
    }, [videoId])
  );

  const isProcessing =
    videoStatus.status === 'PROCESSING' || videoStatus.status === 'UPLOADING';
  const isCompleted = videoStatus.status === 'COMPLETED';
  const isFailed = videoStatus.status === 'FAILED';

  function handleCreateQuote() {
    if (!serviceOrderId) return;
    const partsParam = encodeURIComponent(
      JSON.stringify(videoStatus.extractedParts ?? [])
    );
    router.push(
      `/(shop)/quote/review?serviceOrderId=${serviceOrderId}&extractedParts=${partsParam}`
    );
  }

  function handleRetry() {
    router.back();
  }

  function renderPart({ item }: { item: ExtractedPart }) {
    return (
      <View style={styles.partItem}>
        <View style={styles.partInfo}>
          <Text style={styles.partName}>{item.name}</Text>
          {item.description && (
            <Text style={styles.partDescription}>{item.description}</Text>
          )}
        </View>
        <View style={styles.partQuantity}>
          <Text style={styles.partQuantityText}>x{item.quantity}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Processing Animation */}
      <View style={styles.animationSection}>
        {isProcessing && (
          <>
            <Animated.View
              style={[
                styles.spinnerContainer,
                { transform: [{ rotate: spinInterpolation }] },
              ]}
            >
              <Ionicons name="cog-outline" size={64} color="#2563eb" />
            </Animated.View>
            <Text style={styles.statusTitle}>Processando...</Text>
            <Text style={styles.statusMessage}>
              {STATUS_MESSAGES[videoStatus.status]}
            </Text>
            <ActivityIndicator
              size="small"
              color="#2563eb"
              style={styles.spinner}
            />
          </>
        )}

        {isCompleted && (
          <>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={72} color="#10b981" />
            </View>
            <Text style={styles.statusTitle}>Analise Concluida!</Text>
            <Text style={styles.statusMessage}>
              {STATUS_MESSAGES.COMPLETED}
            </Text>
          </>
        )}

        {isFailed && (
          <>
            <View style={styles.failedIcon}>
              <Ionicons name="alert-circle" size={72} color="#ef4444" />
            </View>
            <Text style={styles.statusTitle}>Falha no Processamento</Text>
            <Text style={styles.statusMessage}>
              {videoStatus.errorMessage || STATUS_MESSAGES.FAILED}
            </Text>
          </>
        )}
      </View>

      {/* Extracted Parts List */}
      {isCompleted && (videoStatus.extractedParts?.length ?? 0) > 0 && (
        <View style={styles.partsSection}>
          <Text style={styles.partsSectionTitle}>
            Pecas Identificadas ({videoStatus.extractedParts!.length})
          </Text>
          <FlatList
            data={videoStatus.extractedParts}
            keyExtractor={(item) => item.id}
            renderItem={renderPart}
            style={styles.partsList}
            contentContainerStyle={styles.partsListContent}
            showsVerticalScrollIndicator={false}
          />
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionsSection}>
        {isCompleted && (
          <TouchableOpacity
            style={styles.createQuoteButton}
            onPress={handleCreateQuote}
            activeOpacity={0.7}
          >
            <Ionicons name="create-outline" size={22} color="#fff" />
            <Text style={styles.createQuoteButtonText}>Criar Cotacao</Text>
          </TouchableOpacity>
        )}

        {isFailed && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRetry}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh-outline" size={22} color="#fff" />
            <Text style={styles.retryButtonText}>Tentar Novamente</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  animationSection: {
    alignItems: 'center',
    paddingTop: 48,
    paddingHorizontal: 32,
    gap: 12,
  },
  spinnerContainer: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  successIcon: {
    marginBottom: 8,
  },
  failedIcon: {
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
  },
  statusMessage: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
  },
  spinner: {
    marginTop: 8,
  },
  partsSection: {
    flex: 1,
    marginTop: 28,
    paddingHorizontal: 20,
  },
  partsSectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  partsList: {
    flex: 1,
  },
  partsListContent: {
    gap: 8,
    paddingBottom: 16,
  },
  partItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  partInfo: {
    flex: 1,
    gap: 2,
  },
  partName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  partDescription: {
    fontSize: 13,
    color: '#64748b',
  },
  partQuantity: {
    backgroundColor: '#dbeafe',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  partQuantityText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  actionsSection: {
    padding: 20,
    paddingBottom: 40,
  },
  createQuoteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
  },
  createQuoteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#ef4444',
    borderRadius: 12,
    paddingVertical: 16,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
