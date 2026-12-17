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
import { colors, fonts, radii } from '../../theme';

type Props = StackScreenProps<ProfileStackParamList, 'HelpCentreScreen'>;

const BULLETS = [
  'Make sure your app is updated to the latest version',
  'Check your internet connection',
  'Try logging out and back in',
  'For virtual try-on issues, ensure your reference photo meets the guidelines (clear, full body, plain background)',
  'For boutique or vendor inquiries, contact them directly via the in-app inbox',
];

function openEmail(address: string) {
  Linking.openURL(`mailto:${address}`).catch(() => {
    Alert.alert('Error', 'Unable to open email client.');
  });
}

export default function HelpCentreScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Help Centre</Text>
        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <Ionicons name="help-circle-outline" size={56} color={colors.accent} style={styles.heroIcon} />
          <Text style={styles.heroHeading}>We're here to help</Text>
          <Text style={styles.heroSubtext}>
            If you're experiencing any issues with the app or have a question about our services, our support team is happy to assist.
          </Text>
        </View>

        <View style={styles.content}>
          {/* Contact Support */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact Support</Text>
            <Text style={styles.sectionBody}>
              For any issues, questions, or feedback, please reach out to us directly by email. We aim to respond within 1–2 business days.
            </Text>
            <TouchableOpacity style={styles.emailButton} onPress={() => openEmail('support@bridee.app')} activeOpacity={0.7}>
              <Ionicons name="mail-outline" size={20} color={colors.accent} style={styles.emailIcon} />
              <Text style={styles.emailText}>support@bridee.app</Text>
            </TouchableOpacity>
          </View>

          {/* Before You Write */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Before You Write</Text>
            <Text style={styles.sectionBody}>
              Before reaching out, you might find your answer here:
            </Text>
            <View style={styles.bulletList}>
              {BULLETS.map((item) => (
                <Text key={item} style={styles.bulletItem}>{'•   '}{item}</Text>
              ))}
            </View>
          </View>

          {/* Partnerships & Business */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Partnerships & Business</Text>
            <Text style={styles.sectionBody}>
              For boutique onboarding, vendor partnerships, or business enquiries, please contact us at:
            </Text>
            <TouchableOpacity style={styles.emailButton} onPress={() => openEmail('partners@bridee.app')} activeOpacity={0.7}>
              <Ionicons name="mail-outline" size={20} color={colors.accent} style={styles.emailIcon} />
              <Text style={styles.emailText}>partners@bridee.app</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <Text style={styles.footer}>Bridee Support — Available Monday to Friday</Text>
          <Text style={styles.footer}>Response time: 1–2 business days</Text>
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
