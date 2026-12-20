import { Platform } from 'react-native';
import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from '../types/navigation';

// Deep links into the app. The public boutique page (https://api.bridee.app/b/<slug>) has an
// "Open in the Bridee app" button that opens bridee://boutique/<boutiqueId>.
// Off on web so Expo web keeps its current URLs.
export const linking: LinkingOptions<RootStackParamList> = {
  enabled: Platform.OS !== 'web',
  prefixes: ['bridee://'],
  config: {
    screens: {
      MainTabs: {
        screens: {
          Explore: {
            initialRouteName: 'ExploreScreen',
            screens: {
              BoutiqueProfileScreen: 'boutique/:boutiqueId',
            },
          },
        },
      },
    },
  },
};
