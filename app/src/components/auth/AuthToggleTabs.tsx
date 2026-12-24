import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { AuthMode } from '../../types/auth';
import { t } from '../../i18n';
import { colors, fonts, radii } from '../../theme';

interface AuthToggleTabsProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
}

export default function AuthToggleTabs({ mode, onModeChange }: AuthToggleTabsProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.tab, mode === 'signin' && styles.activeTab]}
        onPress={() => onModeChange('signin')}
        activeOpacity={0.8}
      >
        <Text style={[styles.tabText, mode === 'signin' && styles.activeTabText]}>
          {t('auth.sign_in')}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.tab, mode === 'signup' && styles.activeTab]}
        onPress={() => onModeChange('signup')}
        activeOpacity={0.8}
      >
        <Text style={[styles.tabText, mode === 'signup' && styles.activeTabText]}>
          {t('auth.sign_up')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.card,
    padding: 4,
    marginBottom: 32,
    width: '100%',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: radii.pill,
  },
  activeTab: {
    backgroundColor: colors.surface,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 15,
    color: colors.textMuted,
    fontFamily: fonts.sans500,
  },
  activeTabText: {
    color: colors.text,
    fontFamily: fonts.sans600,
  },
});
