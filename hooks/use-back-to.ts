import { type Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler } from 'react-native';

/**
 * Returns to `href`, reusing the screen if it is already open. The Android back
 * button does the same, even when the app was opened directly on this screen.
 */
export function useBackTo(href: Href) {
  const router = useRouter();
  const goBack = useCallback(() => router.dismissTo(href), [router, href]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });

      return () => subscription.remove();
    }, [goBack])
  );

  return goBack;
}
