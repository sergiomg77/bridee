import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ScreenHeader from '../../components/shared/ScreenHeader';
import { t } from '../../i18n';
import { colors, fonts } from '../../theme';

export default function CommunityScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title={t('community.title')} />
      <View style={styles.content}>
        <Text style={styles.text}>{t('community.coming_soon')}</Text>
      </View>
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
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 20,
    color: colors.textMuted,
    fontFamily: fonts.serif500,
  },
});
