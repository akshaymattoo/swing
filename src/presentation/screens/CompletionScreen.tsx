import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { completionMessageForSession } from '../../domain/completionMessages';
import type { WorkoutSession } from '../../domain/session';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { AppScreen } from '../components/AppScreen';
import { ActionButton } from '../components/Buttons';
import { CompletionConfetti } from '../components/CompletionConfetti';
import { EditorialIcon } from '../components/EditorialIcon';

type Props = { session: WorkoutSession; onDone: () => void };

export function CompletionScreen({ session, onDone }: Props) {
  const message = useMemo(() => completionMessageForSession(session.id), [session.id]);

  return (
    <AppScreen scroll={false}>
      <View style={styles.content}>
        <CompletionConfetti />
        <Text style={styles.eyebrow}>WORKOUT COMPLETE</Text>
        <View style={styles.check}><EditorialIcon accent="#FFE7A3" color={colors.onPrimary} name="check" size={44} /></View>
        <Text style={styles.title}>You earned{`\n`}this sweat.</Text>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.action}>
          <ActionButton onPress={onDone}>Done</ActionButton>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  eyebrow: { color: colors.primary, fontSize: 12, fontWeight: '900', letterSpacing: 2.2, marginBottom: spacing.lg },
  check: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  title: { color: colors.text, fontSize: 42, lineHeight: 45, fontWeight: '900', letterSpacing: -1.7, textAlign: 'center' },
  message: { color: colors.work, fontSize: 19, fontWeight: '800', lineHeight: 26, marginTop: spacing.xl, maxWidth: 305, textAlign: 'center' },
  action: { width: '100%', marginTop: 40 }
});
