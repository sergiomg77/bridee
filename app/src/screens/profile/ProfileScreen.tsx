import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { supabase } from '../../lib/supabase';
import logger from '../../lib/logger';
import { ProfileStackParamList } from '../../types/navigation';
import { colors, fonts, radii } from '../../theme';

type Props = StackScreenProps<ProfileStackParamList, 'ProfileScreen'>;

type ParamlessProfileScreen = {
  [K in keyof ProfileStackParamList]: ProfileStackParamList[K] extends undefined ? K : never
}[keyof ProfileStackParamList];

type MenuItem = {
  label: string;
  subtitle: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  screen: ParamlessProfileScreen;
};

const MENU: MenuItem[] = [
  {
    label: 'General Information',
    subtitle: 'Name, city, age, body shape',
    icon: 'person-outline',
    screen: 'GeneralInformationScreen',
  },
  {
    label: 'Bridal DNA',
    subtitle: 'Your style personality quiz',
    icon: 'sparkles-outline',
    screen: 'BridalDNAScreen',
  },
  {
    label: 'Share Your Story',
    subtitle: 'Your wedding journey',
    icon: 'book-outline',
    screen: 'ShareYourStoryScreen',
  },
  {
    label: 'Shopping Preferences',
    subtitle: 'Boutique visits, sizing, budget',
    icon: 'bag-outline',
    screen: 'ShoppingPreferencesScreen',
  },
  {
    label: 'Build Your Moodboard',
    subtitle: 'Inspiration & vision board',
    icon: 'images-outline',
    screen: 'BuildYourMoodboardScreen',
  },
  {
    label: 'Settings',
    subtitle: 'Account & preferences',
    icon: 'settings-outline',
    screen: 'SettingsScreen',
  },
];

export default function ProfileScreen({ navigation }: Props) {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        logger.error('ProfileScreen: failed to get session', error);
        return;
      }
      setEmail(data.session?.user.email ?? null);
    });
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Profile</Text>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => navigation.getParent()?.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Avatar + email */}
        <View style={styles.heroSection}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={40} color={colors.accent} />
          </View>
          {email && <Text style={styles.emailText}>{email}</Text>}
        </View>

        {/* Menu */}
        <View style={styles.menuList}>
          {MENU.map((item, index) => (
            <TouchableOpacity
              key={item.screen}
              style={[styles.menuRow, index === MENU.length - 1 && styles.menuRowLast]}
              onPress={() => navigation.navigate(item.screen)}
              activeOpacity={0.7}
            >
              <View style={styles.menuIconWrap}>
                <Ionicons name={item.icon} size={22} color={colors.accent} />
              </View>
              <View style={styles.menuText}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.canvas,
  },
  headerTitle: { fontSize: 20, fontFamily: fonts.serif700, color: colors.text },
  closeButton: { padding: 4 },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 28,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emailText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted },
  menuList: {
    backgroundColor: colors.surface,
    marginTop: 20,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuRowLast: { borderBottomWidth: 0 },
  menuIconWrap: {
    width: 38,
    height: 38,
    borderRadius: radii.card,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  menuText: { flex: 1 },
  menuLabel: { fontSize: 15, fontFamily: fonts.sans600, color: colors.text, marginBottom: 2 },
  menuSubtitle: { fontFamily: fonts.sans400, fontSize: 12, color: colors.textMuted },
});
