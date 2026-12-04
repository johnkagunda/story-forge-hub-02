import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Image, TouchableOpacity,
  TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/RootNavigator';
import { formatDistanceToNow, format } from 'date-fns';

type PostDetailRouteProp = RouteProp<RootStackParamList, 'PostDetail'>;
type Post = {
  id: string; slug: string; title: string; excerpt: string | null;
  cover_image_url: string | null; content: string; created_at: string; author_id: string;
};
type Comment = {
  id: string; content: string; created_at: string; user_id: string;
  profiles: { display_name: string | null; avatar_url: string | null } | null;
};

const db = supabase as any;

export function PostDetailScreen() {
  const route = useRoute<PostDetailRouteProp>();
  const navigation = useNavigation();
  const { slug } = route.params;
  const { session } = useAuth();
  const qc = useQueryClient();
  const [commentText, setCommentText] = useState('');

  const postQ = useQuery({
    queryKey: ['post', slug],
    queryFn: async () => {
      const { data, error } = await supabase.from('posts').select('*').eq('slug', slug).maybeSingle();
      if (error) throw error;
      return data as Post | null;
    },
  });
  const post = postQ.data;

  const votesQ = useQuery({
    queryKey: ['votes', post?.id, session?.user.id],
    enabled: !!post,
    queryFn: async () => {
      const [countRes, myRes] = await Promise.all([
        db.from('votes').select('vote').eq('post_id', post!.id),
        session ? db.from('votes').select('vote').eq('post_id', post!.id).eq('user_id', session.user.id).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      const rows: { vote: string }[] = countRes.data ?? [];
      return {
        upvotes: rows.filter(r => r.vote === 'up').length,
        downvotes: rows.filter(r => r.vote === 'down').length,
        myVote: (myRes.data as { vote: 'up' | 'down' } | null)?.vote ?? null,
      };
    },
  });

  const castVote = useMutation({
    mutationFn: async (direction: 'up' | 'down') => {
      if (!session || !post) { navigation.navigate('Auth' as never); return; }
      const current = votesQ.data?.myVote ?? null;
      if (current === direction) {
        await db.from('votes').delete().eq('post_id', post.id).eq('user_id', session.user.id);
      } else if (!current) {
        await db.from('votes').insert({ post_id: post.id, user_id: session.user.id, vote: direction });
      } else {
        await db.from('votes').update({ vote: direction }).eq('post_id', post.id).eq('user_id', session.user.id);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['votes', post?.id] }),
  });

  const commentsQ = useQuery({
    queryKey: ['comments', post?.id],
    enabled: !!post,
    queryFn: async () => {
      const { data, error } = await db
        .from('comments').select('id, content, created_at, user_id')
        .eq('post_id', post!.id).order('created_at', { ascending: true });
      if (error) throw error;
      if (!data?.length) return [] as Comment[];
      const userIds = [...new Set((data as any[]).map(c => c.user_id))];
      const { data: profiles } = await supabase
        .from('profiles').select('id, display_name, avatar_url').in('id', userIds);
      const profileMap = Object.fromEntries((profiles ?? []).map(p => [p.id, p]));
      return data.map((c: any) => ({
        id: c.id, content: c.content, created_at: c.created_at, user_id: c.user_id,
        profiles: profileMap[c.user_id] ?? null,
      })) as Comment[];
    },
  });

  const addComment = useMutation({
    mutationFn: async () => {
      if (!session || !post) throw new Error('Sign in to comment');
      const trimmed = commentText.trim();
      if (!trimmed) throw new Error('Comment cannot be empty');
      const { error } = await db.from('comments').insert({ post_id: post.id, user_id: session.user.id, content: trimmed });
      if (error) throw error;
    },
    onSuccess: () => {
      setCommentText('');
      qc.invalidateQueries({ queryKey: ['comments', post?.id] });
    },
  });

  const deleteComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from('comments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comments', post?.id] }),
  });

  if (postQ.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundText}>Post not found</Text>
      </View>
    );
  }

  const comments = commentsQ.data ?? [];

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Cover */}
        {post.cover_image_url && (
          <Image source={{ uri: post.cover_image_url }} style={styles.cover} resizeMode="cover" />
        )}

        <View style={styles.body}>
          {/* Date */}
          <Text style={styles.date}>
            {format(new Date(post.created_at), 'MMMM d, yyyy').toUpperCase()}
          </Text>

          {/* Title */}
          <Text style={styles.title}>{post.title}</Text>
          {post.excerpt && <Text style={styles.excerpt}>{post.excerpt}</Text>}

          {/* Vote bar */}
          <View style={styles.voteBar}>
            <TouchableOpacity
              style={[styles.voteBtn, votesQ.data?.myVote === 'up' && styles.voteBtnActive]}
              onPress={() => castVote.mutate('up')}
            >
              <Text style={[styles.voteIcon, votesQ.data?.myVote === 'up' && styles.voteIconActive]}>▲</Text>
              <Text style={[styles.voteCount, votesQ.data?.myVote === 'up' && styles.voteCountActive]}>
                {votesQ.data?.upvotes ?? 0}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.voteBtn, votesQ.data?.myVote === 'down' && styles.voteBtnDown]}
              onPress={() => castVote.mutate('down')}
            >
              <Text style={[styles.voteIcon, votesQ.data?.myVote === 'down' && styles.voteIconDown]}>▼</Text>
              <Text style={[styles.voteCount, votesQ.data?.myVote === 'down' && styles.voteCountDown]}>
                {votesQ.data?.downvotes ?? 0}
              </Text>
            </TouchableOpacity>
            <View style={styles.commentCount}>
              <Text style={styles.commentCountText}>💬 {comments.length}</Text>
            </View>
          </View>

          {/* Content */}
          <Text style={styles.content}>{post.content}</Text>

          {/* Comments */}
          <View style={styles.commentsSection}>
            <Text style={styles.commentsTitle}>
              {comments.length > 0 ? `${comments.length} Comment${comments.length !== 1 ? 's' : ''}` : 'Comments'}
            </Text>

            {/* Add comment */}
            {session ? (
              <View style={styles.commentForm}>
                <View style={styles.commentAvatar}>
                  <Text style={styles.commentAvatarText}>
                    {session.user.email?.[0]?.toUpperCase() ?? '?'}
                  </Text>
                </View>
                <View style={styles.commentInputWrap}>
                  <TextInput
                    style={styles.commentInput}
                    value={commentText}
                    onChangeText={setCommentText}
                    placeholder="Write a comment…"
                    placeholderTextColor={colors.muted}
                    multiline
                    maxLength={1000}
                  />
                  <TouchableOpacity
                    style={[styles.commentSubmit, !commentText.trim() && styles.commentSubmitDisabled]}
                    onPress={() => addComment.mutate()}
                    disabled={!commentText.trim() || addComment.isPending}
                  >
                    <Text style={styles.commentSubmitText}>Post</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.signInPrompt}
                onPress={() => navigation.navigate('Auth' as never)}
              >
                <Text style={styles.signInPromptText}>
                  <Text style={styles.signInLink}>Sign in</Text>
                  <Text style={{ color: colors.muted }}> to join the conversation</Text>
                </Text>
              </TouchableOpacity>
            )}

            {/* Comment list */}
            {commentsQ.isLoading ? (
              <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />
            ) : comments.length === 0 ? (
              <Text style={styles.noComments}>
                No comments yet. Be the first to share your thoughts.
              </Text>
            ) : (
              comments.map(comment => {
                const name = comment.profiles?.display_name ?? 'Anonymous';
                const initial = name[0]?.toUpperCase() ?? '?';
                const canDelete = session?.user.id === comment.user_id;
                return (
                  <View key={comment.id} style={styles.commentItem}>
                    <View style={styles.commentItemAvatar}>
                      <Text style={styles.commentItemAvatarText}>{initial}</Text>
                    </View>
                    <View style={styles.commentItemBody}>
                      <View style={styles.commentItemMeta}>
                        <Text style={styles.commentItemName}>{name}</Text>
                        <Text style={styles.commentItemTime}>
                          · {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                        </Text>
                      </View>
                      <Text style={styles.commentItemContent}>{comment.content}</Text>
                      {canDelete && (
                        <TouchableOpacity
                          onPress={() => Alert.alert('Delete', 'Delete this comment?', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Delete', style: 'destructive', onPress: () => deleteComment.mutate(comment.id) },
                          ])}
                        >
                          <Text style={styles.deleteBtn}>Delete</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  notFoundText: { color: colors.muted, fontSize: 16 },
  cover: { width: '100%', height: 260 },
  body: { padding: 20 },
  date: { color: colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 10 },
  title: { color: colors.foreground, fontSize: 26, fontWeight: '800', lineHeight: 34, marginBottom: 8 },
  excerpt: { color: colors.muted, fontSize: 15, lineHeight: 22, marginBottom: 16 },
  voteBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1,
    borderColor: colors.border, marginBottom: 20,
  },
  voteBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  voteBtnActive: { backgroundColor: colors.primaryLight },
  voteBtnDown: { backgroundColor: 'rgba(239,68,68,0.15)' },
  voteIcon: { color: colors.muted, fontSize: 12 },
  voteIconActive: { color: colors.primary },
  voteIconDown: { color: '#ef4444' },
  voteCount: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  voteCountActive: { color: colors.primary },
  voteCountDown: { color: '#ef4444' },
  commentCount: { marginLeft: 8 },
  commentCountText: { color: colors.muted, fontSize: 13 },
  content: { color: colors.foreground, fontSize: 16, lineHeight: 26, marginBottom: 32 },
  commentsSection: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 20 },
  commentsTitle: { color: colors.foreground, fontSize: 19, fontWeight: '700', marginBottom: 16 },
  commentForm: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  commentAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  commentAvatarText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  commentInputWrap: { flex: 1 },
  commentInput: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    borderRadius: 14, padding: 10, color: colors.foreground, fontSize: 14,
    minHeight: 80, textAlignVertical: 'top',
  },
  commentSubmit: {
    marginTop: 8, alignSelf: 'flex-end',
    backgroundColor: colors.primary, paddingHorizontal: 18, paddingVertical: 7, borderRadius: 16,
  },
  commentSubmitDisabled: { opacity: 0.4 },
  commentSubmitText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  signInPrompt: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 16,
  },
  signInPromptText: { fontSize: 14 },
  signInLink: { color: colors.primary, fontWeight: '700' },
  noComments: { color: colors.muted, fontSize: 14, textAlign: 'center', paddingVertical: 20 },
  commentItem: { flexDirection: 'row', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border + '55' },
  commentItemAvatar: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: colors.mutedBg, justifyContent: 'center', alignItems: 'center', flexShrink: 0,
  },
  commentItemAvatarText: { color: colors.foreground, fontSize: 13, fontWeight: '700' },
  commentItemBody: { flex: 1 },
  commentItemMeta: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  commentItemName: { color: colors.foreground, fontSize: 13, fontWeight: '600' },
  commentItemTime: { color: colors.muted, fontSize: 11, marginLeft: 4 },
  commentItemContent: { color: colors.foreground + 'dd', fontSize: 13, lineHeight: 19 },
  deleteBtn: { color: colors.muted, fontSize: 11, marginTop: 4 },
});
