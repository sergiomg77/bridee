import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { navigationRef } from '../../navigation/navigationRef';
import { useGuest } from '../../guest/GuestContext';
import { colors, fonts, radii, useResponsive } from '../../theme';

type Props = {
  title: string;
  showFilter?: boolean;
  onFilterPress?: () => void;
  onUserPress?: () => void;
  showMessages?: boolean;
  showSearch?: boolean;
};

export default function ScreenHeader({
  title,
  showFilter = false,
  onFilterPress,
  onUserPress,
  showMessages = true,
  showSearch = false,
}: Props) {
  // On wide web screens the side navigation holds Search, Messages and Profile
  const { isTablet } = useResponsive();
  const { isGuest } = useGuest();
  const showShortcuts = !isTablet;

  function handleUserPress() {
    if (onUserPress) {
      onUserPress();
    } else if (navigationRef.isReady()) {
      if (isGuest) navigationRef.navigate('SignIn');
      else navigationRef.navigate('ProfileStack');
    }
  }

  function handleMessagesPress() {
    if (navigationRef.isReady()) {
      navigationRef.navigate('MessagesStack');
    }
  }

  function handleSearchPress() {
    if (navigationRef.isReady()) {
      navigationRef.navigate('SearchStack');
    }
  }

  return (
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.icons}>
        {showFilter && (
          <TouchableOpacity style={styles.iconButton} onPress={onFilterPress} activeOpacity={0.7}>
            <Ionicons name="options-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        )}
        {showShortcuts && showSearch && (
          <TouchableOpacity style={styles.iconButton} onPress={handleSearchPress} activeOpacity={0.7}>
            <Ionicons name="search-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        )}
        {showShortcuts && showMessages && (
          <TouchableOpacity style={styles.iconButton} onPress={handleMessagesPress} activeOpacity={0.7}>
            <Ionicons name="chatbubble-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        )}
        {showShortcuts && (
          <TouchableOpacity style={styles.iconButton} onPress={handleUserPress} activeOpacity={0.7}>
            <Ionicons name="person-circle-outline" size={22} color={colors.text} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    backgroundColor: colors.canvas,
  },
  title: {
    fontSize: 30,
    fontFamily: fonts.serif600,
    letterSpacing: -0.75,
    color: colors.text,
    flexShrink: 1,
  },
  icons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 38,
    height: 38,
    marginLeft: 8,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceGlass,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
