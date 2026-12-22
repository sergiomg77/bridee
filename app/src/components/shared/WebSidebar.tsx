import React from 'react';
import { View, Text, StyleSheet, Pressable, type PressableStateCallbackType } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { navigationRef } from '../../navigation/navigationRef';
import { colors, fonts, radii, useResponsive } from '../../theme';
import { useGuest } from '../../guest/GuestContext';
import { t } from '../../i18n';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type Props = BottomTabBarProps & {
  icons: Record<string, { active: IconName; inactive: IconName }>;
  labels: Record<string, string>;
};

// react-native-web adds `hovered` to the Pressable state; native leaves it out
function isHovered(state: PressableStateCallbackType): boolean {
  return (state as PressableStateCallbackType & { hovered?: boolean }).hovered === true;
}

// Side navigation for the web version at tablet width and up. Replaces the floating
// bottom tab bar, and also holds the Search, Messages and Profile shortcuts that the
// phone layout keeps in ScreenHeader.
export default function WebSidebar({ state, navigation, icons, labels }: Props) {
  const { isDesktop, sidebarWidth } = useResponsive();
  const { isGuest } = useGuest();

  function openModal(name: 'SearchStack' | 'MessagesStack' | 'ProfileStack') {
    if (navigationRef.isReady()) {
      navigationRef.navigate(name);
    }
  }

  function openSignIn() {
    if (navigationRef.isReady()) navigationRef.navigate('SignIn');
  }

  // Guests get back to the landing page from the logo
  function handleBrandPress() {
    if (isGuest && navigationRef.isReady()) navigationRef.navigate('Landing');
  }

  const shortcuts: { key: string; label: string; icon: IconName; onPress: () => void }[] = [
    { key: 'search', label: t('web.search'), icon: 'search-outline', onPress: () => openModal('SearchStack') },
    { key: 'messages', label: t('web.messages'), icon: 'chatbubble-outline', onPress: () => openModal('MessagesStack') },
    isGuest
      ? { key: 'signin', label: t('guest.sign_in_or_up'), icon: 'person-circle-outline', onPress: openSignIn }
      : { key: 'profile', label: t('web.profile'), icon: 'person-circle-outline', onPress: () => openModal('ProfileStack') },
  ];

  return (
    <View style={[styles.sidebar, { width: sidebarWidth }]}>
      <Text
        style={[styles.brand, !isDesktop && styles.brandCompact]}
        onPress={isGuest ? handleBrandPress : undefined}
      >
        {isDesktop ? 'Bridee' : 'B'}
      </Text>

      <View style={styles.group}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const icon = icons[route.name];
          const label = labels[route.name] ?? route.name;

          function onPress() {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          }

          return (
            <Pressable
              key={route.key}
              testID={`tab-${route.name}`}
              accessibilityRole="link"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={onPress}
              style={(state) => [
                styles.item,
                !isDesktop && styles.itemCompact,
                isHovered(state) && styles.itemHover,
                focused && styles.itemActive,
              ]}
            >
              <Ionicons
                name={focused ? icon.active : icon.inactive}
                size={22}
                color={focused ? colors.accent : colors.text}
              />
              {isDesktop ? (
                <Text style={[styles.label, focused && styles.labelActive]}>{label}</Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.group, styles.bottomGroup]}>
        {shortcuts.map((s) => (
          <Pressable
            key={s.key}
            testID={`sidebar-${s.key}`}
            accessibilityRole="button"
            accessibilityLabel={s.label}
            onPress={s.onPress}
            style={(state) => [
              styles.item,
              !isDesktop && styles.itemCompact,
              isHovered(state) && styles.itemHover,
            ]}
          >
            <Ionicons name={s.icon} size={22} color={colors.text} />
            {isDesktop ? <Text style={styles.label}>{s.label}</Text> : null}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    height: '100%',
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  brand: {
    fontFamily: fonts.serif700,
    fontSize: 30,
    color: colors.accent,
    letterSpacing: 1,
    paddingHorizontal: 12,
    marginBottom: 32,
  },
  brandCompact: {
    paddingHorizontal: 0,
    textAlign: 'center',
  },
  group: {
    gap: 4,
  },
  bottomGroup: {
    marginTop: 'auto',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
  },
  itemCompact: {
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  itemHover: {
    backgroundColor: colors.surfaceMuted,
  },
  itemActive: {
    backgroundColor: colors.accentSoft,
  },
  label: {
    fontFamily: fonts.sans500,
    fontSize: 15,
    color: colors.text,
  },
  labelActive: {
    fontFamily: fonts.sans600,
    color: colors.accent,
  },
});
