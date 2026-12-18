import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { supabase } from '../../lib/supabase';
import logger from '../../lib/logger';
import { ProfileStackParamList } from '../../types/navigation';
import { colors, fonts, radii } from '../../theme';
import { getAppVersionLabel } from '../../utils/appVersion';

type Props = StackScreenProps<ProfileStackParamList, 'SettingsScreen'>;

export default function SettingsScreen({ navigation }: Props) {
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogOut() {
    setLoggingOut(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      logger.error('SettingsScreen: signOut failed', error);
      setLoggingOut(false);
    }
    // App.tsx onAuthStateChange handles switching to AuthStack
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        {/* Profile picture placeholder */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={44} color={colors.accent} />
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={14} color={colors.white} />
            </View>
          </View>
          <Text style={styles.avatarHint}>Profile picture coming soon</Text>
        </View>

        {/* Log Out */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.logOutButton, loggingOut && styles.disabled]}
            onPress={handleLogOut}
            activeOpacity={0.8}
            disabled={loggingOut}
          >
            {loggingOut ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Ionicons name="log-out-outline" size={20} color={colors.white} style={styles.logOutIcon} />
                <Text style={styles.logOutText}>Log Out</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText} testID="app-version">
          Version {getAppVersionLabel()}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.canvas,
  },
  headerTitle: { flex: 1, fontSize: 18, fontFamily: fonts.sans700, color: colors.text, textAlign: 'center' },
  headerSpacer: { width: 24 },
  content: { flex: 1, alignItems: 'center', paddingTop: 40, paddingHorizontal: 24 },
  avatarSection: { alignItems: 'center', marginBottom: 48 },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  avatarHint: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted },
  section: { width: '100%' },
  logOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    paddingVertical: 15,
    borderRadius: radii.pill,
  },
  logOutIcon: { marginRight: 8 },
  logOutText: { fontSize: 16, fontFamily: fonts.sans600, color: colors.white },
  disabled: { opacity: 0.6 },
  versionText: { marginTop: 'auto', marginBottom: 16, fontFamily: fonts.sans400, fontSize: 12, color: colors.textMuted },
});
