import { Platform } from 'react-native';
import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from '../types/navigation';

// Native deep links. The public boutique page (https://api.bridee.app/b/<slug>) has an
// "Open in the Bridee app" button that opens bridee://boutique/<boutiqueId>.
const nativeConfig: LinkingOptions<RootStackParamList>['config'] = {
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
// Guests get the public landing page at "/" and Discover at /discover. Members keep Discover at
// "/", and /discover opens it too, so a link shared by a guest works for everyone.
const webConfig = (isGuest: boolean): LinkingOptions<RootStackParamList>['config'] => ({
  screens: {
    ...(isGuest ? { Landing: '', SignIn: 'sign-in' } : {}),
    MainTabs: {
      screens: {
        Home: {
          initialRouteName: 'DiscoverScreen',
          screens: {
            DiscoverScreen: isGuest ? 'discover' : { path: '', alias: ['discover'] },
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
});

const nativeLinking: LinkingOptions<RootStackParamList> = { prefixes: ['bridee://'], config: nativeConfig };
const guestLinking: LinkingOptions<RootStackParamList> = { prefixes: ['bridee://'], config: webConfig(true) };
const memberLinking: LinkingOptions<RootStackParamList> = { prefixes: ['bridee://'], config: webConfig(false) };

export function getLinking(isGuest: boolean): LinkingOptions<RootStackParamList> {
  if (Platform.OS !== 'web') return nativeLinking;
  return isGuest ? guestLinking : memberLinking;
}
