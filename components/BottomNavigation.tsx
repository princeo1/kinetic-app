import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KINETIC_COLORS as colors } from '@/components/AuthControls';
import { dashboardTabs } from '@/constants/dashboard-data';

type TabLabel = (typeof dashboardTabs)[number]['label'];

type BottomNavigationProps = {
  activeTab: TabLabel;
};

export function BottomNavigation({ activeTab }: BottomNavigationProps) {
  const router = useRouter();

  // dismissTo returns to a screen that is already open, and navigate ignores
  // repeat taps, so switching tabs never stacks up duplicate screens.
  const tabActions: Partial<Record<TabLabel, () => void>> = {
    DASHBOARD: () => {
      if (activeTab !== 'DASHBOARD') {
        router.dismissTo('/dashboard');
      }
    },
    HABITS: () => {
      if (activeTab === 'HABITS') {
        router.dismissTo('/habits');
      } else {
        router.navigate('/habits');
      }
    },
  };

  return (
    <View style={styles.bottomNavigation}>
      {dashboardTabs.map((tab) => {
        const isActive = tab.label === activeTab;

        return (
          <Pressable
            key={tab.label}
            onPress={tabActions[tab.label]}
            style={styles.navItem}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}>
            <Ionicons
              name={tab.icon}
              size={23}
              color={isActive ? colors.primary : '#555555'}
            />
            <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
              {tab.label}
            </Text>
            {isActive ? <View style={styles.activeNavIndicator} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNavigation: {
    height: 72,
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#292929',
  },
  navItem: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  navLabel: {
    color: '#555555',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  navLabelActive: {
    color: colors.primary,
  },
  activeNavIndicator: {
    position: 'absolute',
    bottom: 0,
    width: 32,
    height: 2,
    backgroundColor: colors.primary,
  },
});
