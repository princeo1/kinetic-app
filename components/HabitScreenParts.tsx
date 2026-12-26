import { Ionicons } from '@expo/vector-icons';
import type { PropsWithChildren } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  KINETIC_COLORS as colors,
  PrimaryButton,
} from '@/components/AuthControls';
import { BottomNavigation } from '@/components/BottomNavigation';

type HabitScreenLayoutProps = PropsWithChildren<{
  onBack?: () => void;
}>;

export function HabitScreenLayout({ onBack, children }: HabitScreenLayoutProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={8}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Back to habits">
            <Ionicons name="chevron-back" size={25} color={colors.primary} />
          </Pressable>
        ) : null}
        <Text style={styles.logo}>PIKIVA</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>{children}</View>
      </ScrollView>

      <BottomNavigation activeTab="HABITS" />
    </SafeAreaView>
  );
}

export function HabitsLoading() {
  return (
    <View style={styles.message} accessibilityLabel="Loading habits">
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

type HabitsLoadErrorProps = {
  onRetry: () => void;
};

export function HabitsLoadError({ onRetry }: HabitsLoadErrorProps) {
  return (
    <View style={styles.message}>
      <Ionicons name="cloud-offline-outline" size={36} color={colors.outline} />
      <Text style={styles.messageText}>
        Unable to load your habits. Please check your connection and try again.
      </Text>
      <View style={styles.messageButton}>
        <PrimaryButton label="TRY AGAIN" onPress={onRetry} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    height: 64,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#252525',
  },
  backButton: {
    width: 36,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  logo: {
    color: colors.primaryDeep,
    fontSize: 24,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 0,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 50,
  },
  content: {
    width: '100%',
    maxWidth: 1024,
    alignSelf: 'center',
    gap: 28,
  },
  message: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 18,
  },
  messageText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '800',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  messageButton: {
    alignSelf: 'stretch',
  },
});
