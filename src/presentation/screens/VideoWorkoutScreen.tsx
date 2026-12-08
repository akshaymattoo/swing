import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, SafeAreaView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import YoutubePlayer, { PLAYER_STATES } from 'react-native-youtube-iframe';

import { useAnalytics } from '../../analytics/useAnalytics';
import type { VideoWorkout } from '../../domain/videoWorkout';

type Props = {
  workout: VideoWorkout;
  onBack: () => void;
};

export function VideoWorkoutScreen({ workout, onBack }: Props) {
  useKeepAwake();
  const analytics = useAnalytics();
  const { height: viewportHeight, width: viewportWidth } = useWindowDimensions();
  const playerHeight = Math.round(viewportWidth * 9 / 16);
  const [ready, setReady] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const playbackStarted = useRef(false);
  const playbackCompleted = useRef(false);

  const closePlayer = useCallback(() => {
    analytics.capture('daily_video_player_closed', {
      video_id: workout.id,
      playback_started: playbackStarted.current,
      playback_completed: playbackCompleted.current,
    });
    onBack();
  }, [analytics, onBack, workout.id]);

  const openInYouTube = useCallback(async () => {
    analytics.capture('daily_video_external_fallback_opened', {
      video_id: workout.id,
      equipment: workout.equipment,
    });
    try {
      await Linking.openURL(workout.youtubeUrl);
    } catch (error) {
      analytics.error('daily video external fallback failed', error, { video_id: workout.id });
      Alert.alert('Could not open YouTube', 'Please check your connection and try again.');
    }
  }, [analytics, workout]);

  const handlePlaybackState = useCallback((state: PLAYER_STATES) => {
    if (state === PLAYER_STATES.PLAYING && !playbackStarted.current) {
      playbackStarted.current = true;
      analytics.capture('daily_video_playback_started', {
        video_id: workout.id,
        equipment: workout.equipment,
        duration_seconds: workout.durationSeconds,
      });
    }
    if (state === PLAYER_STATES.ENDED && !playbackCompleted.current) {
      playbackCompleted.current = true;
      analytics.capture('daily_video_playback_completed', {
        video_id: workout.id,
        equipment: workout.equipment,
        duration_seconds: workout.durationSeconds,
      });
    }
  }, [analytics, workout]);

  const handlePlayerError = useCallback((error: string) => {
    setPlayerError(error);
    analytics.capture('daily_video_playback_error', {
      video_id: workout.id,
      equipment: workout.equipment,
      error,
    });
  }, [analytics, workout]);

  return (
    <SafeAreaView style={[styles.screen, { minHeight: viewportHeight }]}>
      <Pressable
        accessibilityLabel="Close workout video"
        accessibilityRole="button"
        hitSlop={12}
        onPress={closePlayer}
        style={({ pressed }) => [styles.closeButton, pressed && styles.closeButtonPressed]}
      >
        <Text style={styles.closeIcon}>×</Text>
      </Pressable>

      <View style={styles.playerStage}>
        <View style={[styles.player, { height: playerHeight, width: viewportWidth }]}>
          {!ready && !playerError ? (
            <View pointerEvents="none" style={styles.loading}>
              <ActivityIndicator color="#FFFFFF" size="large" />
              <Text style={styles.loadingText}>Loading workout…</Text>
            </View>
          ) : null}
          {playerError ? (
            <View style={styles.errorState}>
              <Text style={styles.errorTitle}>This workout could not play here.</Text>
              <Pressable onPress={() => void openInYouTube()} style={styles.fallbackButton}>
                <Text style={styles.fallbackText}>Open in YouTube</Text>
              </Pressable>
            </View>
          ) : (
            <YoutubePlayer
              forceAndroidAutoplay
              height={playerHeight}
              initialPlayerParams={{ controls: true, preventFullScreen: false, rel: false }}
              onChangeState={handlePlaybackState}
              onError={handlePlayerError}
              onReady={() => {
                setReady(true);
                analytics.capture('daily_video_player_ready', { video_id: workout.id });
              }}
              play
              useLocalHTML
              baseUrlOverride="https://getswingapp.netlify.app"
              videoId={workout.youtubeVideoId}
              width={viewportWidth}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#000000', flex: 1 },
  closeButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(45, 45, 48, 0.92)',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 28,
    borderWidth: 1,
    height: 56,
    justifyContent: 'center',
    left: 20,
    position: 'absolute',
    top: 18,
    width: 56,
    zIndex: 2,
  },
  closeButtonPressed: { opacity: 0.72, transform: [{ scale: 0.96 }] },
  closeIcon: { color: '#FFFFFF', fontSize: 42, fontWeight: '200', lineHeight: 46, marginTop: -3 },
  playerStage: { flex: 1, justifyContent: 'center' },
  player: { alignSelf: 'center', backgroundColor: '#000000', overflow: 'hidden' },
  loading: { alignItems: 'center', gap: 12, inset: 0, justifyContent: 'center', position: 'absolute', zIndex: 1 },
  loadingText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  errorState: { alignItems: 'center', flex: 1, gap: 20, justifyContent: 'center', padding: 24 },
  errorTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  fallbackButton: { backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 24, paddingVertical: 14 },
  fallbackText: { color: '#111111', fontSize: 16, fontWeight: '800' },
});
