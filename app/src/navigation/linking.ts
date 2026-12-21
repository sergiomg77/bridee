import { Platform } from 'react-native';
import type { LinkingOptions } from '@react-navigation/native';
import type { AuthStackParamList, RootStackParamList } from '../types/navigation';

type LinkedParamList = RootStackParamList & AuthStackParamList;

// Native deep links. The public boutique page (https://api.bridee.app/b/<slug>) has an
// "Open in the Bridee app" button that opens bridee://boutique/<boutiqueId>.
const nativeConfig: LinkingOptions<LinkedParamList>['config'] = {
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
};

// Web: every screen gets a readable URL, so the browser's back button, refresh and shared
// links work. Screens that exist in several tabs get a tab prefix, because two screens
// can't share one URL pattern. /boutique/<id> matches the native deep link.
const webConfig: LinkingOptions<LinkedParamList>['config'] = {
  screens: {
    AuthScreen: 'sign-in',
    Onboarding: 'welcome',
    MainTabs: {
      screens: {
        Home: {
          initialRouteName: 'DiscoverScreen',
          screens: {
            DiscoverScreen: '',
            DressDetailScreen: 'dress/:boutiqueDressId',
            BoutiqueProfileScreen: 'discover/boutique/:boutiqueId',
            TryOnScreen: 'try-on/:boutiqueDressId',
            ReferencePhotoScreen: 'try-on/:boutiqueDressId/photo',
            TryOnResultScreen: 'try-on/:boutiqueDressId/result/:jobId',
            BookAppointmentScreen: 'book/:boutiqueId',
          },
        },
        Explore: {
          initialRouteName: 'ExploreScreen',
          screens: {
            ExploreScreen: 'explore',
            DressDetailScreen: 'explore/dress/:boutiqueDressId',
            BoutiqueProfileScreen: 'boutique/:boutiqueId',
            TryOnScreen: 'explore/try-on/:boutiqueDressId',
            ReferencePhotoScreen: 'explore/try-on/:boutiqueDressId/photo',
            TryOnResultScreen: 'explore/try-on/:boutiqueDressId/result/:jobId',
            BookAppointmentScreen: 'explore/book/:boutiqueId',
          },
        },
        Saved: {
          initialRouteName: 'SavedScreen',
          screens: {
            SavedScreen: 'saved',
            DressDetailScreen: 'saved/dress/:boutiqueDressId',
            BoutiqueProfileScreen: 'saved/boutique/:boutiqueId',
            CompareScreen: 'saved/compare',
            TryOnCollectionScreen: 'saved/try-ons',
            TryOnScreen: 'saved/try-on/:boutiqueDressId',
            ReferencePhotoScreen: 'saved/try-on/:boutiqueDressId/photo',
            TryOnResultScreen: 'saved/try-on/:boutiqueDressId/result/:jobId',
            BookAppointmentScreen: 'saved/book/:boutiqueId',
          },
        },
        Marketplace: {
          initialRouteName: 'MarketplaceHomeScreen',
          screens: {
            MarketplaceHomeScreen: 'marketplace',
            CategoryListingScreen: 'marketplace/category/:categoryId',
            VendorListingScreen: 'marketplace/listing/:listingId',
          },
        },
        Community: 'community',
      },
    },
    ProfileStack: {
      initialRouteName: 'UserProfileScreen',
      screens: {
        UserProfileScreen: 'profile',
        ProfileScreen: 'profile/menu',
        EditProfileScreen: 'profile/edit',
        PromoCodeScreen: 'profile/promo',
        AppointmentsScreen: 'profile/appointments',
        SavedBoutiquesScreen: 'profile/saved-boutiques',
        BoutiqueProfileScreen: 'profile/boutique/:boutiqueId',
        BookAppointmentScreen: 'profile/book/:boutiqueId',
        GeneralInformationScreen: 'profile/general',
        BridalDNAScreen: 'profile/bridal-dna',
        ShareYourStoryScreen: 'profile/story',
        ShoppingPreferencesScreen: 'profile/shopping',
        BuildYourMoodboardScreen: 'profile/moodboard',
        SettingsScreen: 'profile/settings',
        ReferencePhotoScreen: 'profile/photo/:boutiqueDressId',
        LoginSecurityScreen: 'profile/security',
        TermsScreen: 'profile/terms',
        AboutScreen: 'profile/about',
        HelpCentreScreen: 'profile/help',
      },
    },
    SearchStack: {
      initialRouteName: 'SearchScreen',
      screens: {
        SearchScreen: 'search',
        DressDetailScreen: 'search/dress/:boutiqueDressId',
        BoutiqueProfileScreen: 'search/boutique/:boutiqueId',
        BookAppointmentScreen: 'search/book/:boutiqueId',
      },
    },
    MessagesStack: {
      initialRouteName: 'InboxScreen',
      screens: {
        InboxScreen: 'messages',
        ConversationScreen: 'messages/:conversationId',
      },
    },
  },
};

// NavigationContainer is typed with the signed-in tree (RootStackParamList); the web config also
// names the signed-out AuthScreen, which mounts in the same container, hence the cast.
export const linking = {
  prefixes: ['bridee://'],
  config: Platform.OS === 'web' ? webConfig : nativeConfig,
} as LinkingOptions<LinkedParamList> as unknown as LinkingOptions<RootStackParamList>;
