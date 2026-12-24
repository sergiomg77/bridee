import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import type { ProfileStackParamList } from '../../types/navigation';
import { t } from '../../i18n';
import { colors, fonts, radii } from '../../theme';

type Props = StackScreenProps<ProfileStackParamList, 'HelpCentreScreen'>;

const TIP_KEYS = ['help.tip_update', 'help.tip_connection', 'help.tip_login', 'help.tip_tryon', 'help.tip_boutique'];

function openEmail(address: string) {
  Linking.openURL(`mailto:${address}`).catch(() => {
    Alert.alert(t('common.error'), t('help.email_failed'));
  });
}

export default function HelpCentreScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>{t('user_profile.help_centre')}</Text>
        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <Ionicons name="help-circle-outline" size={56} color={colors.accent} style={styles.heroIcon} />
          <Text style={styles.heroHeading}>{t('help.hero_title')}</Text>
          <Text style={styles.heroSubtext}>
            {t('help.hero_body')}
          </Text>
        </View>

        <View style={styles.content}>
          {/* Contact Support */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('help.contact_title')}</Text>
            <Text style={styles.sectionBody}>
              {t('help.contact_body')}
            </Text>
            <TouchableOpacity style={styles.emailButton} onPress={() => openEmail('support@bridee.app')} activeOpacity={0.7}>
              <Ionicons name="mail-outline" size={20} color={colors.accent} style={styles.emailIcon} />
              <Text style={styles.emailText}>support@bridee.app</Text>
            </TouchableOpacity>
          </View>

          {/* Before You Write */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('help.before_title')}</Text>
            <Text style={styles.sectionBody}>
              {t('help.before_body')}
            </Text>
            <View style={styles.bulletList}>
              {TIP_KEYS.map((key) => (
                <Text key={key} style={styles.bulletItem}>{'•   '}{t(key)}</Text>
              ))}
            </View>
          </View>

          {/* Partnerships & Business */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('help.partners_title')}</Text>
            <Text style={styles.sectionBody}>
              {t('help.partners_body')}
            </Text>
            <TouchableOpacity style={styles.emailButton} onPress={() => openEmail('partners@bridee.app')} activeOpacity={0.7}>
              <Ionicons name="mail-outline" size={20} color={colors.accent} style={styles.emailIcon} />
              <Text style={styles.emailText}>partners@bridee.app</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <Text style={styles.footer}>{t('help.footer_hours')}</Text>
          <Text style={styles.footer}>{t('help.footer_response')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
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

  scroll: { paddingBottom: 48 },

  hero: {
    backgroundColor: colors.surface,
    padding: 32,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  heroIcon: { marginBottom: 16 },
  heroHeading: {
    fontSize: 20,
    fontFamily: fonts.serif700,
    color: colors.text,
    textAlign: 'center',
  },
  heroSubtext: {
    fontFamily: fonts.sans400,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 8,
  },

  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  section: {
    marginTop: 24,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: fonts.sans700,
    color: colors.accent,
    marginBottom: 6,
  },
  sectionBody: {
    fontFamily: fonts.sans400,
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 22,
  },
  emailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginTop: 16,
  },
  emailIcon: { marginRight: 10 },
  emailText: {
    fontSize: 15,
    fontFamily: fonts.sans600,
    color: colors.accent,
  },

  bulletList: { marginTop: 10 },
  bulletItem: {
    fontFamily: fonts.sans400,
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 24,
    marginBottom: 4,
  },

  footer: {
    color: colors.textMuted,
    fontFamily: fonts.sans400,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
