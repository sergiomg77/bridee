import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StackActions } from '@react-navigation/native';

import AuthScreen from '../screens/auth/AuthScreen';
import DiscoverScreen from '../screens/discover/DiscoverScreen';
import ExploreScreen from '../screens/explore/ExploreScreen';
import SavedScreen from '../screens/saved/SavedScreen';
import DressDetailScreen from '../screens/dress/DressDetailScreen';
import BoutiqueProfileScreen from '../screens/boutique/BoutiqueProfileScreen';
import CompareScreen from '../screens/compare/CompareScreen';
import TryOnCollectionScreen from '../screens/tryon/TryOnCollectionScreen';
import TryOnScreen from '../screens/tryon/TryOnScreen';
import ReferencePhotoScreen from '../screens/tryon/ReferencePhotoScreen';
import TryOnResultScreen from '../screens/tryon/TryOnResultScreen';
import BookAppointmentScreen from '../screens/appointments/BookAppointmentScreen';
import SearchScreen from '../screens/search/SearchScreen';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';
import InboxScreen from '../screens/messages/InboxScreen';
import ConversationScreen from '../screens/messages/ConversationScreen';
import MarketplaceHomeScreen from '../screens/marketplace/MarketplaceHomeScreen';
import CategoryListingScreen from '../screens/marketplace/CategoryListingScreen';
import VendorListingScreen from '../screens/marketplace/VendorListingScreen';
import CommunityScreen from '../screens/community/CommunityScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import UserProfileScreen from '../screens/profile/UserProfileScreen';
import GeneralInformationScreen from '../screens/profile/GeneralInformationScreen';
import BridalDNAScreen from '../screens/profile/BridalDNAScreen';
import ShareYourStoryScreen from '../screens/profile/ShareYourStoryScreen';
import ShoppingPreferencesScreen from '../screens/profile/ShoppingPreferencesScreen';
import BuildYourMoodboardScreen from '../screens/profile/BuildYourMoodboardScreen';
import SettingsScreen from '../screens/profile/SettingsScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import PromoCodeScreen from '../screens/profile/PromoCodeScreen';
import AppointmentsScreen from '../screens/appointments/AppointmentsScreen';
import SavedBoutiquesScreen from '../screens/boutique/SavedBoutiquesScreen';
import LoginSecurityScreen from '../screens/profile/LoginSecurityScreen';
import TermsScreen from '../screens/profile/TermsScreen';
import AboutScreen from '../screens/profile/AboutScreen';
import HelpCentreScreen from '../screens/profile/HelpCentreScreen';

import type {
  AuthStackParamList,
  DiscoverStackParamList,
  ExploreStackParamList,
  SavedStackParamList,
  SearchStackParamList,
  MessagesStackParamList,
  MarketplaceStackParamList,
  AppTabParamList,
  ProfileStackParamList,
  RootStackParamList,
} from '../types/navigation';
import { colors, fonts, radii, shadows, useResponsive } from '../theme';
import { t, useLocale } from '../i18n';
import { useGuest } from '../guest/GuestContext';
import { membersOnly } from '../guest/membersOnly';
import LandingScreen from '../screens/landing/LandingScreen';
import WebSignInScreen from '../screens/auth/WebSignInScreen';
import WebSidebar from '../components/shared/WebSidebar';

const AuthNav = createStackNavigator<AuthStackParamList>();
const DiscoverNav = createStackNavigator<DiscoverStackParamList>();
const ExploreNav = createStackNavigator<ExploreStackParamList>();
const SavedNav = createStackNavigator<SavedStackParamList>();
const SearchNav = createStackNavigator<SearchStackParamList>();
const MessagesNav = createStackNavigator<MessagesStackParamList>();
const MarketplaceNav = createStackNavigator<MarketplaceStackParamList>();
const ProfileNav = createStackNavigator<ProfileStackParamList>();
const Tab = createBottomTabNavigator<AppTabParamList>();
const RootNav = createStackNavigator<RootStackParamList>();

// Web: React Navigation lets a full-window screen grow to the height of its content and leaves
// scrolling to the page, but public/index.html turns page scrolling off. flex keeps every screen
// at window height so its own ScrollView scrolls. Native screens already have it.
const STACK_OPTIONS = { headerShown: false, cardStyle: { flex: 1 } } as const;

// Screens that need an account. On native, membersOnly returns the screen unchanged.
const TryOnMembersScreen = membersOnly(TryOnScreen, 'tryon');
const ReferencePhotoMembersScreen = membersOnly(ReferencePhotoScreen, 'tryon');
const TryOnResultMembersScreen = membersOnly(TryOnResultScreen, 'tryon');
const TryOnCollectionMembersScreen = membersOnly(TryOnCollectionScreen, 'tryon');
const BookAppointmentMembersScreen = membersOnly(BookAppointmentScreen, 'book');
const SavedMembersScreen = membersOnly(SavedScreen, 'save');
const CompareMembersScreen = membersOnly(CompareScreen, 'save');
const SavedBoutiquesMembersScreen = membersOnly(SavedBoutiquesScreen, 'save');
const InboxMembersScreen = membersOnly(InboxScreen, 'messages');
const ConversationMembersScreen = membersOnly(ConversationScreen, 'messages');
const BridalDNAMembersScreen = membersOnly(BridalDNAScreen, 'dna');
const UserProfileMembersScreen = membersOnly(UserProfileScreen, 'profile');
const ProfileMembersScreen = membersOnly(ProfileScreen, 'profile');
const EditProfileMembersScreen = membersOnly(EditProfileScreen, 'profile');
const PromoCodeMembersScreen = membersOnly(PromoCodeScreen, 'profile');
const AppointmentsMembersScreen = membersOnly(AppointmentsScreen, 'profile');
const GeneralInformationMembersScreen = membersOnly(GeneralInformationScreen, 'profile');
const ShareYourStoryMembersScreen = membersOnly(ShareYourStoryScreen, 'profile');
const ShoppingPreferencesMembersScreen = membersOnly(ShoppingPreferencesScreen, 'profile');
const BuildYourMoodboardMembersScreen = membersOnly(BuildYourMoodboardScreen, 'profile');
const SettingsMembersScreen = membersOnly(SettingsScreen, 'profile');
const LoginSecurityMembersScreen = membersOnly(LoginSecurityScreen, 'profile');

export function AuthStack() {
  return (
    <AuthNav.Navigator screenOptions={STACK_OPTIONS}>
      <AuthNav.Screen name="AuthScreen" component={AuthScreen} />
    </AuthNav.Navigator>
  );
}

function DiscoverStack() {
  return (
    <DiscoverNav.Navigator screenOptions={STACK_OPTIONS}>
      <DiscoverNav.Screen name="DiscoverScreen" component={DiscoverScreen} />
      <DiscoverNav.Screen name="DressDetailScreen" component={DressDetailScreen as React.ComponentType} />
      <DiscoverNav.Screen name="BoutiqueProfileScreen" component={BoutiqueProfileScreen as React.ComponentType} />
      <DiscoverNav.Screen name="TryOnScreen" component={TryOnMembersScreen as React.ComponentType} />
      <DiscoverNav.Screen name="ReferencePhotoScreen" component={ReferencePhotoMembersScreen as React.ComponentType} />
      <DiscoverNav.Screen name="TryOnResultScreen" component={TryOnResultMembersScreen as React.ComponentType} />
      <DiscoverNav.Screen name="BookAppointmentScreen" component={BookAppointmentMembersScreen as React.ComponentType} />
    </DiscoverNav.Navigator>
  );
}

function ExploreStack() {
  return (
    <ExploreNav.Navigator screenOptions={STACK_OPTIONS}>
      <ExploreNav.Screen name="ExploreScreen" component={ExploreScreen} />
      <ExploreNav.Screen name="DressDetailScreen" component={DressDetailScreen as React.ComponentType} />
      <ExploreNav.Screen name="BoutiqueProfileScreen" component={BoutiqueProfileScreen as React.ComponentType} />
      <ExploreNav.Screen name="TryOnScreen" component={TryOnMembersScreen as React.ComponentType} />
      <ExploreNav.Screen name="ReferencePhotoScreen" component={ReferencePhotoMembersScreen as React.ComponentType} />
      <ExploreNav.Screen name="TryOnResultScreen" component={TryOnResultMembersScreen as React.ComponentType} />
      <ExploreNav.Screen name="BookAppointmentScreen" component={BookAppointmentMembersScreen as React.ComponentType} />
    </ExploreNav.Navigator>
  );
}

function SavedStack() {
  return (
    <SavedNav.Navigator screenOptions={STACK_OPTIONS}>
      <SavedNav.Screen name="SavedScreen" component={SavedMembersScreen} />
      <SavedNav.Screen name="DressDetailScreen" component={DressDetailScreen as React.ComponentType} />
      <SavedNav.Screen name="BoutiqueProfileScreen" component={BoutiqueProfileScreen as React.ComponentType} />
      <SavedNav.Screen name="CompareScreen" component={CompareMembersScreen} />
      <SavedNav.Screen name="TryOnCollectionScreen" component={TryOnCollectionMembersScreen} />
      <SavedNav.Screen name="TryOnScreen" component={TryOnMembersScreen as React.ComponentType} />
      <SavedNav.Screen name="ReferencePhotoScreen" component={ReferencePhotoMembersScreen as React.ComponentType} />
      <SavedNav.Screen name="TryOnResultScreen" component={TryOnResultMembersScreen as React.ComponentType} />
      <SavedNav.Screen name="BookAppointmentScreen" component={BookAppointmentMembersScreen as React.ComponentType} />
    </SavedNav.Navigator>
  );
}

function MarketplaceStack() {
  return (
    <MarketplaceNav.Navigator screenOptions={STACK_OPTIONS}>
      <MarketplaceNav.Screen name="MarketplaceHomeScreen" component={MarketplaceHomeScreen} />
      <MarketplaceNav.Screen name="CategoryListingScreen" component={CategoryListingScreen as React.ComponentType} />
      <MarketplaceNav.Screen name="VendorListingScreen" component={VendorListingScreen as React.ComponentType} />
    </MarketplaceNav.Navigator>
  );
}

function SearchStack() {
  return (
    <SearchNav.Navigator screenOptions={STACK_OPTIONS}>
      <SearchNav.Screen name="SearchScreen" component={SearchScreen} />
      <SearchNav.Screen name="DressDetailScreen" component={DressDetailScreen as React.ComponentType} />
      <SearchNav.Screen name="BoutiqueProfileScreen" component={BoutiqueProfileScreen as React.ComponentType} />
      <SearchNav.Screen name="BookAppointmentScreen" component={BookAppointmentMembersScreen as React.ComponentType} />
    </SearchNav.Navigator>
  );
}

function MessagesStack() {
  return (
    <MessagesNav.Navigator screenOptions={STACK_OPTIONS}>
      <MessagesNav.Screen name="InboxScreen" component={InboxMembersScreen} />
      <MessagesNav.Screen name="ConversationScreen" component={ConversationMembersScreen} />
    </MessagesNav.Navigator>
  );
}

function ProfileStack() {
  return (
    <ProfileNav.Navigator screenOptions={STACK_OPTIONS}>
      <ProfileNav.Screen name="UserProfileScreen" component={UserProfileMembersScreen as React.ComponentType} />
      <ProfileNav.Screen name="ProfileScreen" component={ProfileMembersScreen} />
      <ProfileNav.Screen name="EditProfileScreen" component={EditProfileMembersScreen as React.ComponentType} />
      <ProfileNav.Screen name="PromoCodeScreen" component={PromoCodeMembersScreen as React.ComponentType} />
      <ProfileNav.Screen name="AppointmentsScreen" component={AppointmentsMembersScreen as React.ComponentType} />
      <ProfileNav.Screen name="SavedBoutiquesScreen" component={SavedBoutiquesMembersScreen as React.ComponentType} />
      <ProfileNav.Screen name="BoutiqueProfileScreen" component={BoutiqueProfileScreen as React.ComponentType} />
      <ProfileNav.Screen name="BookAppointmentScreen" component={BookAppointmentMembersScreen as React.ComponentType} />
      <ProfileNav.Screen name="GeneralInformationScreen" component={GeneralInformationMembersScreen} />
      <ProfileNav.Screen name="BridalDNAScreen" component={BridalDNAMembersScreen} />
      <ProfileNav.Screen name="ShareYourStoryScreen" component={ShareYourStoryMembersScreen} />
      <ProfileNav.Screen name="ShoppingPreferencesScreen" component={ShoppingPreferencesMembersScreen} />
      <ProfileNav.Screen name="BuildYourMoodboardScreen" component={BuildYourMoodboardMembersScreen} />
      <ProfileNav.Screen name="SettingsScreen" component={SettingsMembersScreen} />
      <ProfileNav.Screen name="ReferencePhotoScreen" component={ReferencePhotoMembersScreen as React.ComponentType} />
      <ProfileNav.Screen name="LoginSecurityScreen" component={LoginSecurityMembersScreen} />
      <ProfileNav.Screen name="TermsScreen" component={TermsScreen} />
      <ProfileNav.Screen name="AboutScreen" component={AboutScreen} />
      <ProfileNav.Screen name="HelpCentreScreen" component={HelpCentreScreen} />
    </ProfileNav.Navigator>
  );
}

type TabIconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<keyof AppTabParamList, { active: TabIconName; inactive: TabIconName }> = {
  Home: { active: 'home', inactive: 'home-outline' },
  Explore: { active: 'compass', inactive: 'compass-outline' },
  Saved: { active: 'heart', inactive: 'heart-outline' },
  Marketplace: { active: 'bag', inactive: 'bag-outline' },
  Community: { active: 'people', inactive: 'people-outline' },
};

function MainTabs() {
  const insets = useSafeAreaInsets();
  // Web at tablet width and up: side navigation instead of the floating bottom bar
  const { isTablet } = useResponsive();
  const locale = useLocale();
  const labels: Record<keyof AppTabParamList, string> = {
    Home: t('tabs.discover'),
    Explore: t('tabs.explore'),
    Saved: t('tabs.saved'),
    Marketplace: t('tabs.marketplace'),
    Community: t('tabs.community'),
  };

  // The key redraws the open tabs in the new language when the bride changes it in her profile
  return (
    <Tab.Navigator
      key={locale}
      tabBar={isTablet ? (props) => <WebSidebar {...props} icons={TAB_ICONS} labels={labels} /> : undefined}
      screenOptions={({ route }) => ({
        tabBarPosition: isTablet ? 'left' : 'bottom',
        headerShown: false,
        tabBarAccessibilityLabel: labels[route.name as keyof AppTabParamList],
        tabBarButtonTestID: `tab-${route.name}`,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          position: 'relative',
          height: 68,
          marginHorizontal: 16,
          marginBottom: Math.max(insets.bottom, 12),
          paddingTop: 8,
          paddingBottom: 6,
          borderRadius: radii.pill,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: colors.borderGlass,
          backgroundColor: colors.surfaceGlass,
          ...shadows.floating,
        },
        tabBarSafeAreaInsets: { bottom: 0 },
        tabBarLabel: ({ focused, color }) => (
          <View style={styles.tabLabelWrap}>
            <Text
              style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {labels[route.name as keyof AppTabParamList]}
            </Text>
            <View style={[styles.tabDot, focused && styles.tabDotActive]} />
          </View>
        ),
        tabBarIcon: ({ focused, color }) => {
          const icons = TAB_ICONS[route.name as keyof AppTabParamList];
          const iconName = focused ? icons.active : icons.inactive;
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={DiscoverStack} />
      <Tab.Screen name="Explore" component={ExploreStack} />
      <Tab.Screen
        name="Saved"
        component={SavedStack}
        listeners={({ navigation, route }) => ({
          tabPress: () => {
            const state = (route as { state?: { index?: number; key?: string } }).state;
            if (state && typeof state.index === 'number' && state.index > 0 && state.key) {
              navigation.dispatch({ ...StackActions.popToTop(), target: state.key });
            }
          },
        })}
      />
      <Tab.Screen name="Marketplace" component={MarketplaceStack} />
      <Tab.Screen name="Community" component={CommunityScreen} />
    </Tab.Navigator>
  );
}

export function AppStack() {
  const { isGuest } = useGuest();
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem('bridee_onboarding_done').then((val) => {
      setOnboardingDone(val === 'true');
    });
  }, []);

  if (onboardingDone === null) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <RootNav.Navigator
      screenOptions={STACK_OPTIONS}
      initialRouteName={isGuest ? 'Landing' : onboardingDone || Platform.OS === 'web' ? 'MainTabs' : 'Onboarding'}
    >
      {isGuest ? (
        <>
          <RootNav.Screen name="Landing" component={LandingScreen} />
          <RootNav.Screen name="SignIn" component={WebSignInScreen} />
        </>
      ) : null}
      {/* Web: a guest who signs in from the landing page has already seen what Bridee does */}
      {Platform.OS !== 'web' ? <RootNav.Screen name="Onboarding" component={OnboardingScreen} /> : null}
      <RootNav.Screen name="MainTabs" component={MainTabs} />
      <RootNav.Screen
        name="ProfileStack"
        component={ProfileStack}
        options={{ presentation: 'modal' }}
      />
      <RootNav.Screen
        name="SearchStack"
        component={SearchStack}
        options={{ presentation: 'modal' }}
      />
      <RootNav.Screen
        name="MessagesStack"
        component={MessagesStack}
        options={{ presentation: 'modal' }}
      />
    </RootNav.Navigator>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabelWrap: {
    alignItems: 'center',
  },
  tabLabel: {
    fontFamily: fonts.sans500,
    fontSize: 10,
  },
  tabLabelActive: {
    fontFamily: fonts.sans600,
  },
  tabDot: {
    width: 4,
    height: 4,
    marginTop: 3,
    borderRadius: radii.pill,
    backgroundColor: 'transparent',
  },
  tabDotActive: {
    backgroundColor: colors.accent,
  },
});
