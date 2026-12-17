import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { ProfileStackParamList } from '../../types/navigation';
import { colors, fonts } from '../../theme';

type Props = StackScreenProps<ProfileStackParamList, 'BuildYourMoodboardScreen'>;

export default function BuildYourMoodboardScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Build Your Moodboard</Text>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.content}>
        <Ionicons name="images-outline" size={48} color={colors.textFaint} />
        <Text style={styles.comingSoon}>Coming soon…</Text>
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
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  comingSoon: { fontFamily: fonts.sans400, fontSize: 16, color: colors.textMuted },
});
