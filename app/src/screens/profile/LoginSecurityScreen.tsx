import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { supabase } from '../../lib/supabase';
import { deleteAccount } from '../../services/profile/profileService';
import { getDateLocale, t } from '../../i18n';
import logger from '../../lib/logger';
import type { ProfileStackParamList } from '../../types/navigation';
import { colors, fonts } from '../../theme';

type Props = StackScreenProps<ProfileStackParamList, 'LoginSecurityScreen'>;

export default function LoginSecurityScreen({ navigation }: Props) {
  const [email, setEmail] = useState<string | null>(null);
  const [lastLogin, setLastLogin] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    setEmail(user?.email ?? null);
    if (user?.last_sign_in_at) {
      setLastLogin(formatDate(user.last_sign_in_at));
    }
    setLoading(false);
  }

  function formatDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString(getDateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })
      + ', '
      + d.toLocaleTimeString(getDateLocale(), { hour: '2-digit', minute: '2-digit' });
  }

  async function handleChangePassword() {
    if (!email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) {
      logger.error('LoginSecurityScreen: resetPasswordForEmail failed', { error: error.message });
    }
    // Supabase returns { data: {}, error: null } even when rate-limited,
    // so we always show the success message — the email is sent when not throttled.
    Alert.alert(t('common.done'), t('login_security.password_reset_sent'));
  }

  function handleDeleteAccount() {
    Alert.alert(
      t('login_security.delete_confirm_title'),
      t('login_security.delete_confirm_message'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.delete'), style: 'destructive', onPress: confirmDelete },
      ]
    );
  }

  async function confirmDelete() {
    setDeleting(true);
    const { error } = await deleteAccount();
    if (error) {
      logger.error('LoginSecurityScreen: deleteAccount failed', { error });
      Alert.alert(t('common.error'), error);
      setDeleting(false);
      return;
    }
    await supabase.auth.signOut();
    // onAuthStateChange in App.tsx handles navigation to AuthStack
  }

  function renderInfoRow(
    icon: React.ComponentProps<typeof Ionicons>['name'],
    label: string,
    value: string | null
  ) {
    return (
      <View style={styles.menuItem}>
        <Ionicons name={icon} size={20} color={colors.textMuted} style={styles.menuIcon} />
        <Text style={styles.menuLabel}>{label}</Text>
        <Text style={styles.menuValue} numberOfLines={1}>{value ?? '—'}</Text>
      </View>
    );
  }

  function renderActionRow(
    icon: React.ComponentProps<typeof Ionicons>['name'],
    label: string,
    onPress: () => void,
    destructive = false
  ) {
    return (
      <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
        <Ionicons name={icon} size={20} color={destructive ? colors.accent : colors.textMuted} style={styles.menuIcon} />
        <Text style={[styles.menuLabel, destructive && styles.menuLabelDestructive]}>{label}</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
      </TouchableOpacity>
    );
  }

  function renderSection(title: string, children: React.ReactNode) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>{title}</Text>
        <View style={styles.sectionCard}>{children}</View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>{t('login_security.title')}</Text>
        <View style={styles.topBarSpacer} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {renderSection(t('login_security.section_account'), <>
            {renderInfoRow('mail-outline', t('login_security.email_label'), email)}
            {renderInfoRow('time-outline', t('login_security.last_login'), lastLogin)}
          </>)}

          {renderSection(t('login_security.section_security'), <>
            {renderActionRow('key-outline', t('login_security.change_password'), handleChangePassword)}
            {renderActionRow('trash-outline', t('login_security.delete_account'), handleDeleteAccount, true)}
          </>)}
        </ScrollView>
      )}

      {deleting && (
        <View style={styles.deletingOverlay}>
          <ActivityIndicator size="large" color={colors.white} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    maxWidth: 430,
    alignSelf: 'center',
    width: '100%',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.canvas,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { padding: 4, marginRight: 8 },
  topBarTitle: { flex: 1, fontSize: 20, fontFamily: fonts.serif700, color: colors.text },
  topBarSpacer: { width: 36 },

  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingBottom: 40 },

  section: { marginTop: 20 },
  sectionHeader: {
    fontSize: 12,
    fontFamily: fonts.sans600,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuIcon: { marginRight: 14 },
  menuLabel: { flex: 1, fontFamily: fonts.sans400, fontSize: 15, color: colors.text },
  menuLabelDestructive: { color: colors.error },
  menuValue: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted, marginRight: 8, maxWidth: 180 },

  deletingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(58,46,43,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
