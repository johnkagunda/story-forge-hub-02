import React from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/RootNavigator';
import { formatDistanceToNow } from 'date-fns';

type Post = {
  id: string; slug: string; title: string; excerpt: string | null;
  cover_image_url: string | null; created_at: string; views: number;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function PostCard({ post, rank, isTrending }: { post: Post; rank: number; isTrending: boolean }) {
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
          <Image source={{ uri: post.cover_image_url }} style={styles.media} resizeMode="cover" />
          <View style={styles.mediaTint} />
          <View style={styles.pillWrap}>
            {isTrending ? (
              <Text style={styles.rankText}>#{rank}</Text>
            ) : (
              <View style={styles.newPill}>
                <Text style={styles.newPillText}>NEW</Text>
              </View>
            )}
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
          {isTrending ? (
            <Text style={styles.viewCount}>👁 {post.views.toLocaleString()}</Text>
          ) : (
            <Text style={styles.freshBadge}>✦ Fresh</Text>
          )}
        </View>
        <Text style={styles.title} numberOfLines={3}>{post.title}</Text>
        {post.excerpt && <Text style={styles.excerpt} numberOfLines={2}>{post.excerpt}</Text>}
        <Text style={styles.readMore}>Read full story</Text>
      </View>
    </TouchableOpacity>
  );
}

export function ExploreScreen() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['posts', 'explore'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('posts')
        .select('id, slug, title, excerpt, cover_image_url, created_at, author_id, post_views(count)')
        .eq('published', true)
        .limit(50);
      if (error) throw error;
      const rows = (data ?? []).map((p: any) => ({
        id: p.id, slug: p.slug, title: p.title, excerpt: p.excerpt,
        cover_image_url: p.cover_image_url, created_at: p.created_at,
        views: Array.isArray(p.post_views) ? (p.post_views[0]?.count ?? 0) : 0,
      })) as Post[];
      const hasViews = rows.some(r => r.views > 0);
      rows.sort(hasViews
        ? (a, b) => b.views - a.views
        : (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      return { posts: rows, isTrending: hasViews };
    },
  });

  const isTrending = data?.isTrending ?? false;

  return (
    <View style={styles.container}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>{isTrending ? 'Trending' : 'Explore'}</Text>
        <Text style={styles.pageSubtitle}>
          {isTrending ? 'Stories people are reading most' : 'Latest stories to discover'}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : error ? (
        <View style={styles.loadingWrap}>
          <Text style={styles.errorText}>Failed to load posts</Text>
        </View>
      ) : (
        <FlatList
          data={data?.posts}
          keyExtractor={item => item.id}
          renderItem={({ item, index }) => (
            <PostCard post={item} rank={index + 1} isTrending={isTrending} />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>✍️</Text>
              <Text style={styles.emptyTitle}>No stories yet</Text>
              <Text style={styles.emptySubtitle}>Check back soon.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  pageHeader: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
  pageTitle: { color: colors.foreground, fontSize: 22, fontWeight: '800' },
  pageSubtitle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { borderBottomWidth: 1, borderBottomColor: colors.border },
  mediaWrap: { width: '100%', aspectRatio: 4 / 3, position: 'relative' },
  media: { width: '100%', height: '100%' },
  mediaTint: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  pillWrap: { position: 'absolute', bottom: 12, left: 12 },
  rankText: { color: 'rgba(255,255,255,0.85)', fontSize: 28, fontWeight: '800' },
  newPill: { backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4 },
  newPillText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  cardBody: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  avatarSmall: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 6,
  },
  avatarSmallText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  sourceName: { color: colors.foreground, fontSize: 12, fontWeight: '600' },
  dot: { color: colors.muted, marginHorizontal: 4, fontSize: 12 },
  timeAgo: { color: colors.muted, fontSize: 12 },
  viewCount: { color: colors.muted, fontSize: 11 },
  freshBadge: { color: colors.primary, fontSize: 11, fontWeight: '600' },
  title: { color: colors.foreground, fontSize: 17, fontWeight: '700', lineHeight: 24, marginBottom: 6 },
  excerpt: { color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 4 },
  readMore: { color: colors.primary, fontSize: 12, fontWeight: '600', marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32 },
  emptyEmoji: { fontSize: 36, marginBottom: 12 },
  emptyTitle: { color: colors.foreground, fontSize: 18, fontWeight: '700', marginBottom: 6 },
  emptySubtitle: { color: colors.muted, fontSize: 14, textAlign: 'center' },
  errorText: { color: colors.destructive, fontSize: 14 },
});
