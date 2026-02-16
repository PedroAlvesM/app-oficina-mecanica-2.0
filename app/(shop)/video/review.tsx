import { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';
import api from '@/lib/api/client';
import { getAccessToken } from '@/lib/api/client';

export default function ReviewVideoScreen() {
  const router = useRouter();
  const { videoUri, serviceOrderId } = useLocalSearchParams<{
    videoUri: string;
    serviceOrderId: string;
  }>();

  const videoRef = useRef<Video>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  function handlePlayPause() {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pauseAsync();
    } else {
      videoRef.current.playAsync();
    }
    setIsPlaying(!isPlaying);
  }

  async function handleUpload() {
    if (!videoUri || !serviceOrderId) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const fileInfo = await FileSystem.getInfoAsync(videoUri);
      if (!fileInfo.exists) {
        Toast.show({
          type: 'error',
          text1: 'Erro',
          text2: 'Arquivo de video nao encontrado.',
        });
        return;
      }

      const token = getAccessToken();
      const uploadTask = FileSystem.createUploadTask(
        `${api.defaults.baseURL}/api/service-orders/${serviceOrderId}/videos`,
        videoUri,
        {
          httpMethod: 'POST',
          uploadType: FileSystem.FileSystemUploadType.MULTIPART,
          fieldName: 'video',
          headers: {
            Authorization: token ? `Bearer ${token}` : '',
          },
        },
        (progress) => {
          const pct = progress.totalBytesSent / progress.totalBytesExpectedToSend;
          setUploadProgress(Math.round(pct * 100));
        }
      );

      const response = await uploadTask.uploadAsync();

      if (response && response.status >= 200 && response.status < 300) {
        const data = JSON.parse(response.body);
        const videoId = data.data?.id;

        Toast.show({
          type: 'success',
          text1: 'Video enviado',
          text2: 'O video esta sendo processado pela IA.',
        });

        router.replace(
          `/(shop)/video/processing?videoId=${videoId}&serviceOrderId=${serviceOrderId}`
        );
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Erro no envio',
        text2: 'Nao foi possivel enviar o video. Tente novamente.',
      });
    } finally {
      setIsUploading(false);
    }
  }

  function handleDiscard() {
    router.back();
  }

  return (
    <View style={styles.container}>
      {/* Video Preview */}
      <View style={styles.videoContainer}>
        {videoUri ? (
          <Video
            ref={videoRef}
            source={{ uri: videoUri }}
            style={styles.video}
            resizeMode={ResizeMode.CONTAIN}
            isLooping
            onPlaybackStatusUpdate={(status) => {
              if (status.isLoaded) {
                setIsPlaying(status.isPlaying);
              }
            }}
          />
        ) : (
          <View style={styles.noVideo}>
            <Ionicons name="videocam-off-outline" size={48} color="#94a3b8" />
            <Text style={styles.noVideoText}>Video nao disponivel</Text>
          </View>
        )}

        {/* Play/Pause Overlay */}
        {videoUri && !isUploading && (
          <TouchableOpacity
            style={styles.playOverlay}
            onPress={handlePlayPause}
            activeOpacity={0.7}
          >
            {!isPlaying && (
              <View style={styles.playButton}>
                <Ionicons name="play" size={32} color="#fff" />
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Upload Progress */}
      {isUploading && (
        <View style={styles.progressSection}>
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, { width: `${uploadProgress}%` }]}
            />
          </View>
          <View style={styles.progressInfo}>
            <ActivityIndicator size="small" color="#2563eb" />
            <Text style={styles.progressText}>
              Enviando video... {uploadProgress}%
            </Text>
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionsSection}>
        {!isUploading && (
          <>
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={handleUpload}
              activeOpacity={0.7}
            >
              <Ionicons name="cloud-upload-outline" size={22} color="#fff" />
              <Text style={styles.uploadButtonText}>Enviar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.discardButton}
              onPress={handleDiscard}
              activeOpacity={0.7}
            >
              <Ionicons name="trash-outline" size={20} color="#ef4444" />
              <Text style={styles.discardButtonText}>Descartar e Regravar</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  videoContainer: {
    flex: 1,
    position: 'relative',
  },
  video: {
    flex: 1,
  },
  noVideo: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  noVideoText: {
    fontSize: 15,
    color: '#94a3b8',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 4,
  },
  progressSection: {
    backgroundColor: '#111',
    padding: 20,
    gap: 12,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#374151',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2563eb',
    borderRadius: 3,
  },
  progressInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  progressText: {
    fontSize: 14,
    color: '#e2e8f0',
    fontWeight: '500',
  },
  actionsSection: {
    backgroundColor: '#f8fafc',
    padding: 20,
    paddingBottom: 40,
    gap: 12,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  discardButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  discardButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ef4444',
  },
});
