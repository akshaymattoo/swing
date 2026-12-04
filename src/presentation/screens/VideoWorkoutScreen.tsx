import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import YoutubePlayer, { PLAYER_STATES } from 'react-native-youtube-iframe';

import { useAnalytics } from '../../analytics/useAnalytics';
import type { VideoWorkout } from '../../domain/videoWorkout';
import { colors } from '../../theme/colors';
import { radii, spacing } from '../../theme/spacing';
import { formatChannelName, formatDuration, formatPrimaryVideoFocus } from '../formatters';
import { AppScreen } from '../components/AppScreen';
import { ActionButton, BackButton } from '../components/Buttons';

type Props = {
  workout: VideoWorkout;
  onBack: () => void;
};

export function VideoWorkoutScreen({ workout, onBack }: Props) {
  useKeepAwake();
  const analytics = useAnalytics();
  const { width: viewportWidth } = useWindowDimensions();
  const playerWidth = Math.max(200, viewportWidth - spacing.xl * 2);
  const playerHeight = Math.max(200, Math.round(playerWidth * 9 / 16));
  const [ready, setReady] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const playbackStarted = useRef(false);
  const playbackCompleted = useRef(false);
  const focus = formatPrimaryVideoFocus(workout.focus);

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
    <AppScreen left={<BackButton onPress={onBack} />} title="Workout">
      <View style={styles.details}>
        <Text style={styles.channel}>{formatChannelName(workout.channelName)}</Text>
        <Text numberOfLines={2} style={styles.title}>{workout.title}</Text>
        <Text style={styles.metadata}>{formatDuration(workout.durationSeconds)} · {focus.label}</Text>
      </View>

      <View style={[styles.player, { height: playerHeight, width: playerWidth }]}>
        {!ready && !playerError ? (
          <View pointerEvents="none" style={styles.loading}>
            <ActivityIndicator color={colors.onPrimary} size="large" />
            <Text style={styles.loadingText}>Loading workout…</Text>
          </View>
        ) : null}
        {playerError ? (
          <View style={styles.errorState}>
            <Text style={styles.errorTitle}>This video could not play inside Swing.</Text>
            <Text style={styles.errorCopy}>You can still continue the workout in YouTube.</Text>
          </View>
        ) : (
          <YoutubePlayer
            height={playerHeight}
            initialPlayerParams={{ controls: true, preventFullScreen: false, rel: false }}
            onChangeState={handlePlaybackState}
            onError={handlePlayerError}
            onReady={() => {
              setReady(true);
              analytics.capture('daily_video_player_ready', { video_id: workout.id });
            }}
            useLocalHTML
            baseUrlOverride="https://getswingapp.netlify.app"
            videoId={workout.youtubeVideoId}
            width={playerWidth}
          />
        )}
      </View>

      <View style={styles.guidance}>
        <Text style={styles.guidanceTitle}>Ready when you are.</Text>
        <Text style={styles.guidanceCopy}>Press play and follow your coach. Swing will keep this screen awake while you train.</Text>
      </View>

      <ActionButton onPress={() => void openInYouTube()} variant="secondary">
        Open in YouTube
      </ActionButton>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  details: { gap: spacing.xs },
  channel: { color: colors.work, fontSize: 13, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase' },
  title: { color: colors.text, fontSize: 24, fontWeight: '900', letterSpacing: -0.5, lineHeight: 29 },
  metadata: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  player: { alignSelf: 'center', backgroundColor: '#000000', borderRadius: radii.md, overflow: 'hidden' },
  loading: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, zIndex: 1 },
  loadingText: { color: colors.onPrimary, fontSize: 14, fontWeight: '700' },
  errorState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.xl },
  errorTitle: { color: colors.onPrimary, fontSize: 18, fontWeight: '900', textAlign: 'center' },
  errorCopy: { color: '#D8E7E5', fontSize: 14, textAlign: 'center' },
  guidance: { backgroundColor: colors.featuredSurface, borderRadius: radii.md, gap: spacing.xs, padding: spacing.lg },
  guidanceTitle: { color: colors.onFeatured, fontSize: 18, fontWeight: '900' },
  guidanceCopy: { color: colors.featuredMuted, fontSize: 14, lineHeight: 20 },
});
