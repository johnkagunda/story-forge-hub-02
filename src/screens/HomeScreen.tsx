import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TextInput,
  TouchableOpacity, RefreshControl, Image, ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/RootNavigator';
import { formatDistanceToNow } from 'date-fns';

const { width } = Dimensions.get('window');

type Post = {
  id: string; slug: string; title: string;
  excerpt: string | null; cover_image_url: string | null; created_at: string;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function VoteButtons({ postId }: { postId: string }) {
  const { session } = useAuth();
  const navigation = useNavigation<NavigationProp>();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['votes', postId, session?.user.id],
    queryFn: async () => {
      const db = supabase as any;
      const [countRes, myRes] = await Promise.all([
        db.from('votes').select('vote').eq('post_id', postId),
        session ? db.from('votes').select('vote').eq('post_id', postId).eq('user_id', session.user.id).maybeSingle()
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

  const vote = useMutation({
    mutationFn: async (direction: 'up' | 'down') => {
      if (!session) { navigation.navigate('Auth'); return; }
      const db = supabase as any;
      const current = data?.myVote ?? null;
      if (current === direction) {
        await db.from('votes').delete().eq('post_id', postId).eq('user_id', session.user.id);
      } else if (!current) {
        await db.from('votes').insert({ post_id: postId, user_id: session.user.id, vote: direction });
      } else {
        await db.from('votes').update({ vote: direction }).eq('post_id', postId).eq('user_id', session.user.id);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['votes', postId] }),
  });

  return (
    <View style={styles.voteRow}>
      <TouchableOpacity
        style={[styles.voteBtn, data?.myVote === 'up' && styles.voteBtnActive]}
        onPress={() => vote.mutate('up')}
      >
        <Text style={[styles.voteIcon, data?.myVote === 'up' && styles.voteIconActive]}>▲</Text>
        <Text style={[styles.voteCount, data?.myVote === 'up' && styles.voteCountActive]}>
          {data?.upvotes ?? 0}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.voteBtn, data?.myVote === 'down' && styles.voteBtnDown]}
        onPress={() => vote.mutate('down')}
      >
        <Text style={[styles.voteIcon, data?.myVote === 'down' && styles.voteIconDown]}>▼</Text>
        <Text style={[styles.voteCount, data?.myVote === 'down' && styles.voteCountDown]}>
          {data?.downvotes ?? 0}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function PostCard({ post }: { post: Post }) {
  const navigation = useNavigation<NavigationProp>();
  const timeAgo = formatDistanceToNow(new Date(post.created_at), { addSuffix: false });

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('PostDetail', { slug: post.slug })}
      activeOpacity={0.85}
    >
      {post.cover_image_url && (
        <View style={styles.mediaWrap}>
          <Image
            source={{ uri: post.cover_image_url }}
            style={styles.media}
            resizeMode="cover"
          />
          <View style={styles.mediaGradient} />
          <View style={styles.categoryPillWrap}>
            <View style={styles.categoryPill}>
              <Text style={styles.categoryPillText}>STORY</Text>
            </View>
          </View>
        </View>
      )}

      <View style={styles.cardBody}>
        <View style={styles.metaRow}>
          <View style={styles.avatarSmall}>
            <Text style={styles.avatarSmallText}>W</Text>
          </View>
          <Text style={styles.sourceName}>SoshoBird</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.timeAgo}>{timeAgo} ago</Text>
          <View style={{ flex: 1 }} />
          <Text style={styles.moreBtn}>···</Text>
        </View>

        <Text style={styles.title} numberOfLines={3}>{post.title}</Text>
        {post.excerpt && (
          <Text style={styles.excerpt} numberOfLines={2}>{post.excerpt}</Text>
        )}
        <Text style={styles.readMore}>Read full story</Text>
      </View>

      <View style={styles.actionRow}>
        <VoteButtons postId={post.id} />
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={styles.actionBtn}>
          <Text style={styles.actionBtnText}>↗</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn}>
          <Text style={styles.actionBtnText}>🔖</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

export function HomeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['posts', 'list', query],
    queryFn: async () => {
      let q = supabase
        .from('posts')
        .select('id, slug, title, excerpt, cover_image_url, created_at, author_id')
        .eq('published', true);
      if (query) {
        q = q.or(`title.ilike.%${query}%,excerpt.ilike.%${query}%,content.ilike.%${query}%`);
      }
      const { data, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      return data as Post[];
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await qc.invalidateQueries({ queryKey: ['posts', 'list', query] });
    setRefreshing(false);
  }, [qc, query]);

  const handleSearch = (text: string) => {
    setSearch(text);
    const t = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(t);
  };

  const clearSearch = () => { setSearch(''); setQuery(''); };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>
          <Text style={styles.logoBlack}>Sosho</Text>
          <Text style={styles.logoPrimary}>Bird</Text>
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Auth')}>
          <Text style={styles.signInBtn}>Sign in</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={handleSearch}
          placeholder="Search stories..."
          placeholderTextColor={colors.muted}
        />
        {search ? (
          <TouchableOpacity onPress={clearSearch}>
            <Text style={styles.clearBtn}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Create post FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreatePost')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {isLoading ? (
        <View style={styles.center}>
          {[1, 2, 3].map(i => (
            <View key={i} style={styles.skeleton}>
              <View style={styles.skeletonMedia} />
              <View style={styles.skeletonBody}>
                <View style={styles.skeletonLine} />
                <View style={[styles.skeletonLine, { width: '80%' }]} />
              </View>
            </View>
          ))}
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>Failed to load posts</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={item => item.id}
          renderItem={({ item }) => <PostCard post={item} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>{query ? '🔍' : '✍️'}</Text>
              <Text style={styles.emptyTitle}>
                {query ? 'No matching stories' : 'No posts yet'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {query
                  ? `Nothing for "${query}". Try a different keyword.`
                  : 'The first story is coming soon.'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8,
    backgroundColor: colors.background,
  },
  logo: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  logoBlack: { color: colors.foreground },
  logoPrimary: { color: colors.primary },
  signInBtn: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, marginBottom: 4,
    backgroundColor: colors.card, borderRadius: 20,
    paddingHorizontal: 12, height: 40,
    borderWidth: 1, borderColor: colors.border,
  },
  searchIcon: { fontSize: 13, marginRight: 6 },
  searchInput: { flex: 1, color: colors.foreground, fontSize: 14 },
  clearBtn: { color: colors.muted, fontSize: 14, padding: 4 },

  card: {
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  mediaWrap: { width: '100%', aspectRatio: 4 / 3, position: 'relative' },
  media: { width: '100%', height: '100%' },
  mediaGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    // simulate gradient from bottom
    borderBottomWidth: 0,
  },
  categoryPillWrap: { position: 'absolute', bottom: 12, left: 12 },
  categoryPill: {
    backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 4,
  },
  categoryPillText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },

  cardBody: { paddingHorizontal: 16, paddingTop: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  avatarSmall: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center',
    marginRight: 6,
  },
  avatarSmallText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  sourceName: { color: colors.foreground, fontSize: 12, fontWeight: '600' },
  dot: { color: colors.muted, marginHorizontal: 4, fontSize: 12 },
  timeAgo: { color: colors.muted, fontSize: 12 },
  moreBtn: { color: colors.muted, fontSize: 14, letterSpacing: 2 },

  title: { color: colors.foreground, fontSize: 17, fontWeight: '700', lineHeight: 24, marginBottom: 6 },
  excerpt: { color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 4 },
  readMore: { color: colors.primary, fontSize: 12, fontWeight: '600', marginTop: 2, marginBottom: 12 },

  actionRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingBottom: 14,
  },
  voteRow: { flexDirection: 'row', gap: 4 },
  voteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
  },
  voteBtnActive: { backgroundColor: colors.primaryLight },
  voteBtnDown: { backgroundColor: 'rgba(239,68,68,0.15)' },
  voteIcon: { color: colors.muted, fontSize: 12 },
  voteIconActive: { color: colors.primary },
  voteIconDown: { color: '#ef4444' },
  voteCount: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  voteCountActive: { color: colors.primary },
  voteCountDown: { color: '#ef4444' },
  actionBtn: { padding: 8 },
  actionBtnText: { color: colors.muted, fontSize: 15 },

  fab: {
    position: 'absolute', right: 16, bottom: 16, zIndex: 10,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 8,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 30, fontWeight: '300' },

  center: { flex: 1 },
  skeleton: { borderBottomWidth: 1, borderBottomColor: colors.border },
  skeletonMedia: { aspectRatio: 4 / 3, backgroundColor: colors.card },
  skeletonBody: { padding: 16, gap: 8 },
  skeletonLine: { height: 14, backgroundColor: colors.card, borderRadius: 4, width: '100%' },
  errorText: { color: colors.destructive, textAlign: 'center', marginTop: 40 },
  empty: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32 },
  emptyEmoji: { fontSize: 36, marginBottom: 12 },
  emptyTitle: { color: colors.foreground, fontSize: 18, fontWeight: '700', marginBottom: 6 },
  emptySubtitle: { color: colors.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
