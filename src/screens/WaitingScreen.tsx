// =============================================
// Écran d'attente avant la session
// =============================================
import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Share,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, ChatMessage } from '../types';
import { useGroupStore } from '../store/useGroupStore';
import { useAuthStore } from '../store/useAuthStore';
import { sendChatMessage, subscribeToChatMessages } from '../services/firebaseService';
import MemberAvatar from '../components/MemberAvatar';
import { colors, typography, spacing, borderRadius } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Waiting'>;
type RouteT = RouteProp<RootStackParamList, 'Waiting'>;

export default function WaitingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { groupId } = route.params;

  const { currentGroup, startSwipeSession } = useGroupStore();
  const { user } = useAuthStore();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const isAdmin = user?.id === currentGroup?.adminId;
  const canStart = (currentGroup?.members.length ?? 0) >= 2;

  useEffect(() => {
    if (!currentGroup) return;
    const unsub = subscribeToChatMessages(groupId, (msgs) => {
      setMessages(msgs);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return unsub;
  }, [groupId]);

  useEffect(() => {
    if (currentGroup?.status === 'swiping') {
      navigation.replace('Swipe', { groupId });
    }
  }, [currentGroup?.status]);

  const handleSend = async () => {
    if (!chatText.trim() || !user) return;
    await sendChatMessage(groupId, {
      userId: user.id,
      pseudo: user.pseudo,
      avatarColor: user.avatarColor,
      text: chatText.trim(),
    });
    setChatText('');
  };

  const handleStart = async () => {
    await startSwipeSession();
    navigation.replace('Swipe', { groupId });
  };

  const handleShare = async () => {
    if (!currentGroup) return;
    await Share.share({
      message: `Rejoins ma session WhatToWatch ! Code: ${currentGroup.code}`,
      title: `WhatToWatch - ${currentGroup.name}`,
    });
  };

  if (!currentGroup) return null;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.groupName}>{currentGroup.name}</Text>
          <Text style={styles.subtitle}>
            {currentGroup.members.length} membre{currentGroup.members.length > 1 ? 's' : ''}{' '}
            connecté{currentGroup.members.length > 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity style={styles.codeBox} onPress={handleShare}>
          <Text style={styles.codeLabel}>CODE</Text>
          <Text style={styles.codeValue}>{currentGroup.code}</Text>
          <Text style={styles.codeShare}>Partager</Text>
        </TouchableOpacity>
      </View>

      {/* Membres */}
      <View style={styles.membersSection}>
        <Text style={styles.sectionLabel}>Membres</Text>
        <View style={styles.membersRow}>
          {currentGroup.members.map((member) => (
            <View key={member.id} style={styles.memberItem}>
              <MemberAvatar user={member} size={52} showPseudo />
              {member.id === currentGroup.adminId && (
                <Text style={styles.adminBadge}>Admin</Text>
              )}
            </View>
          ))}
          {/* Slot vide */}
          <View style={styles.emptySlot}>
            <Text style={styles.emptySlotText}>+</Text>
          </View>
        </View>

        {!canStart && (
          <View style={styles.waitingHint}>
            <Text style={styles.waitingHintText}>
              ⏳ En attente d'au moins 2 membres pour commencer
            </Text>
          </View>
        )}
      </View>

      {/* Chat */}
      <View style={styles.chatContainer}>
        <Text style={styles.sectionLabel}>Chat 💬</Text>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          style={styles.chatList}
          contentContainerStyle={styles.chatContent}
          renderItem={({ item }) => (
            <View
              style={[
                styles.chatMessage,
                item.userId === user?.id && styles.chatMessageOwn,
              ]}
            >
              {item.userId !== user?.id && (
                <View
                  style={[styles.chatAvatar, { backgroundColor: item.avatarColor }]}
                >
                  <Text style={styles.chatAvatarText}>{item.pseudo[0].toUpperCase()}</Text>
                </View>
              )}
              <View
                style={[
                  styles.chatBubble,
                  item.userId === user?.id
                    ? styles.chatBubbleOwn
                    : styles.chatBubbleOther,
                ]}
              >
                {item.userId !== user?.id && (
                  <Text style={styles.chatPseudo}>{item.pseudo}</Text>
                )}
                <Text style={styles.chatText}>{item.text}</Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.chatEmpty}>Dites bonjour ! 👋</Text>
          }
        />

        <View style={styles.chatInputRow}>
          <TextInput
            style={styles.chatInput}
            placeholder="Écrire un message..."
            placeholderTextColor={colors.textMuted}
            value={chatText}
            onChangeText={setChatText}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[styles.sendBtn, !chatText.trim() && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!chatText.trim()}
          >
            <Text style={styles.sendBtnText}>➤</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bouton lancer (admin seulement) */}
      {isAdmin && (
        <View style={styles.startSection}>
          <TouchableOpacity
            style={[styles.startBtn, !canStart && styles.startBtnDisabled]}
            onPress={handleStart}
            disabled={!canStart}
          >
            <Text style={styles.startBtnText}>
              {canStart ? '🎬 Lancer la session !' : `⏳ Attente de membres (${currentGroup.members.length}/2 min)`}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {!isAdmin && (
        <View style={styles.startSection}>
          <View style={styles.waitingAdmin}>
            <Text style={styles.waitingAdminText}>
              ⏳ En attente que l'admin lance la session...
            </Text>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 60,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.base,
  },
  groupName: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
    maxWidth: 200,
  },
  subtitle: { color: colors.textSecondary, fontSize: typography.sizes.sm, marginTop: 4 },
  codeBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    gap: 2,
  },
  codeLabel: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    letterSpacing: 1,
  },
  codeValue: {
    color: colors.primary,
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.extraBold,
    letterSpacing: 4,
  },
  codeShare: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
  },
  membersSection: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  sectionLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  membersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  memberItem: { alignItems: 'center', gap: 4 },
  adminBadge: {
    backgroundColor: colors.primary,
    color: '#fff',
    fontSize: typography.sizes.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  emptySlot: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptySlotText: { color: colors.textMuted, fontSize: 24 },
  waitingHint: {
    backgroundColor: `${colors.accent}15`,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: `${colors.accent}30`,
  },
  waitingHintText: {
    color: colors.accent,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
  },
  chatContainer: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.base,
    gap: spacing.sm,
  },
  chatList: { flex: 1 },
  chatContent: { paddingVertical: spacing.md, gap: spacing.sm },
  chatEmpty: {
    color: colors.textMuted,
    textAlign: 'center',
    fontSize: typography.sizes.sm,
    marginTop: spacing.xl,
  },
  chatMessage: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  chatMessageOwn: { flexDirection: 'row-reverse' },
  chatAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatAvatarText: { color: '#fff', fontSize: typography.sizes.xs, fontWeight: typography.weights.bold },
  chatBubble: {
    maxWidth: '75%',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  chatBubbleOwn: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  chatBubbleOther: { backgroundColor: colors.surface, borderBottomLeftRadius: 4 },
  chatPseudo: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semiBold,
  },
  chatText: { color: colors.textPrimary, fontSize: typography.sizes.sm },
  chatInputRow: { flexDirection: 'row', gap: spacing.sm, paddingBottom: spacing.md },
  chatInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: '#fff', fontSize: typography.sizes.base },
  startSection: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing['2xl'],
    paddingTop: spacing.md,
  },
  startBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  startBtnDisabled: { opacity: 0.5, backgroundColor: colors.surface },
  startBtnText: {
    color: '#fff',
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
  },
  waitingAdmin: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  waitingAdminText: { color: colors.textSecondary, fontSize: typography.sizes.sm },
});
