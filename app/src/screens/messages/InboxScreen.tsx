import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { getInbox } from '../../services/conversation/conversationService';
import { getStorageUrl } from '../../utils/image';
import { formatRelativeTime } from '../../utils/date';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import type { Conversation } from '../../types/message';
import type { MessagesStackParamList } from '../../types/navigation';
import { colors, fonts, radii } from '../../theme';

type Props = StackScreenProps<MessagesStackParamList, 'InboxScreen'>;

export default function InboxScreen({ navigation }: Props) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function load(isRefresh = false) {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage(null);

    const { data, error } = await getInbox();
    if (error) {
      logger.error('InboxScreen: getInbox failed', { error });
      setErrorMessage(error);
    } else {
      const sorted = (data ?? []).sort((a, b) => {
        const aTime = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
        const bTime = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
        return bTime - aTime;
      });
      setConversations(sorted);
    }

    if (isRefresh) {
      setRefreshing(false);
    } else {
      setLoading(false);
    }
  }

  const filtered = query.trim()
    ? conversations.filter((c) =>
        c.participant_name.toLowerCase().includes(query.trim().toLowerCase())
      )
    : conversations;

  function renderItem({ item }: { item: Conversation }) {
    const avatarUri = item.participant_avatar_path
      ? getStorageUrl('boutique-logos', item.participant_avatar_path, 'thumb')
      : null;

    const isUnread = item.unread_count > 0;

    return (
      <TouchableOpacity
        style={styles.row}
        onPress={() =>
          navigation.navigate('ConversationScreen', {
            conversationId: item.id,
            participantName: item.participant_name,
          })
        }
        activeOpacity={0.8}
      >
        {/* Avatar */}
        <View style={styles.avatarContainer}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} resizeMode="cover" />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="storefront-outline" size={20} color={colors.accent} />
            </View>
          )}
          {isUnread && <View style={styles.unreadDot} />}
        </View>

        {/* Content */}
        <View style={styles.rowContent}>
          <View style={styles.rowTop}>
            <Text style={[styles.participantName, isUnread && styles.participantNameBold]} numberOfLines={1}>
              {item.participant_name}
            </Text>
            {item.last_message_at ? (
              <Text style={styles.timeText}>{formatRelativeTime(item.last_message_at)}</Text>
            ) : null}
          </View>
          <Text style={[styles.preview, isUnread && styles.previewBold]} numberOfLines={1}>
            {item.last_message?.content ?? t('messages.empty_subtitle')}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('messages.title')}</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={16} color={colors.textFaint} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder={t('messages.search_placeholder')}
          placeholderTextColor={colors.textFaint}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.7}>
            <Ionicons name="close-circle" size={16} color={colors.textFaint} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => load()}>
            <Text style={styles.retryText}>{t('common.try_again')}</Text>
          </TouchableOpacity>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="chatbubbles-outline" size={48} color={colors.textFaint} />
          <Text style={styles.emptyTitle}>
            {query ? t('search.no_results') : t('messages.empty_title')}
          </Text>
          {!query && (
            <Text style={styles.emptySubtitle}>{t('messages.empty_subtitle')}</Text>
          )}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={colors.accent}
            />
          }
        />
      )}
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

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: fonts.serif700,
    color: colors.text,
  },
  closeButton: { padding: 4 },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.card,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.sans400,
    fontSize: 14,
    color: colors.text,
    padding: 0,
  },

  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  errorText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.error, textAlign: 'center' },
  retryButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryText: { color: colors.white, fontFamily: fonts.sans600, fontSize: 14 },
  emptyTitle: { fontSize: 18, fontFamily: fonts.sans600, color: colors.text, textAlign: 'center' },
  emptySubtitle: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted, textAlign: 'center' },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
    backgroundColor: colors.surface,
  },
  separator: { height: 1, backgroundColor: colors.surfaceMuted, marginLeft: 78 },

  avatarContainer: { position: 'relative' },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.white,
  },

  rowContent: { flex: 1 },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  participantName: { fontSize: 15, fontFamily: fonts.sans500, color: colors.text, flex: 1 },
  participantNameBold: { fontFamily: fonts.sans700 },
  timeText: { fontFamily: fonts.sans400, fontSize: 12, color: colors.textFaint, marginLeft: 8 },
  preview: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted },
  previewBold: { color: colors.textMuted, fontFamily: fonts.sans500 },
});
