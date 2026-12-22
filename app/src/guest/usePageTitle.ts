import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';

// Web: browser tab and search result title for the open screen. No effect on native.
export function usePageTitle(title: string | null | undefined): void {
  const navigation = useNavigation();

  useEffect(() => {
    if (Platform.OS === 'web' && title) {
      navigation.setOptions({ title });
    }
  }, [navigation, title]);
}
