import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, Image, Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { colors } from '../theme/colors';

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80) + '-' + Date.now().toString(36);
}

export function CreatePostScreen() {
  const navigation = useNavigation();
  const { session } = useAuth();
  const qc = useQueryClient();

  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const publish = useMutation({
    mutationFn: async () => {
      if (!session) throw new Error('Must be signed in');
      if (!title.trim() || !content.trim()) throw new Error('Title and content are required');
      const slug = slugify(title);
      const { error } = await supabase.from('posts').insert({
        title: title.trim(),
        excerpt: excerpt.trim() || null,
        content: content.trim(),
        cover_image_url: coverUrl.trim() || null,
        slug,
        author_id: session.user.id,
        published: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] });
      Alert.alert('Published!', 'Your story is live.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    },
    onError: (e: Error) => Alert.alert('Error', e.message),
  });

  const handlePickImage = async () => {
    // On web, prompt for URL; on native you'd use expo-image-picker
    Alert.prompt?.(
      'Cover Image URL',
      'Paste a public image URL',
      (url) => { if (url) setCoverUrl(url.trim()); },
      'plain-text',
      coverUrl,
    ) ?? Alert.alert('Cover Image', 'On mobile, paste a public image URL in the field below.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* Cover URL input */}
      <Text style={styles.label}>Cover image URL (optional)</Text>
      <TextInput
        style={styles.input}
        value={coverUrl}
        onChangeText={setCoverUrl}
        placeholder="https://example.com/image.jpg"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        keyboardType="url"
      />
      {coverUrl ? (
        <View style={styles.previewWrap}>
          <Image source={{ uri: coverUrl }} style={styles.preview} resizeMode="cover" />
          <TouchableOpacity style={styles.clearPreview} onPress={() => setCoverUrl('')}>
            <Text style={styles.clearPreviewText}>✕</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Title */}
      <Text style={styles.label}>Title *</Text>
      <TextInput
        style={[styles.input, styles.titleInput]}
        value={title}
        onChangeText={setTitle}
        placeholder="Your story title"
        placeholderTextColor={colors.muted}
        maxLength={140}
        multiline
      />

      {/* Excerpt */}
      <Text style={styles.label}>Excerpt (optional)</Text>
      <TextInput
        style={styles.input}
        value={excerpt}
        onChangeText={setExcerpt}
        placeholder="One line to hook the reader"
        placeholderTextColor={colors.muted}
        maxLength={240}
      />

      {/* Content */}
      <Text style={styles.label}>Content *</Text>
      <TextInput
        style={[styles.input, styles.contentInput]}
        value={content}
        onChangeText={setContent}
        placeholder="Tell your story…"
        placeholderTextColor={colors.muted}
        multiline
        textAlignVertical="top"
      />

      <TouchableOpacity
        style={[styles.publishBtn, (publish.isPending || !title.trim() || !content.trim()) && styles.publishBtnDisabled]}
        onPress={() => publish.mutate()}
        disabled={publish.isPending || !title.trim() || !content.trim()}
      >
        {publish.isPending
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.publishBtnText}>Publish Story</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 60 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 16 },
  input: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, padding: 12, color: colors.foreground, fontSize: 14,
  },
  titleInput: { fontSize: 16, fontWeight: '700', minHeight: 60 },
  contentInput: { minHeight: 200, lineHeight: 22 },
  previewWrap: { marginTop: 8, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  preview: { width: '100%', height: 200 },
  clearPreview: {
    position: 'absolute', top: 8, right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 12,
    width: 28, height: 28, justifyContent: 'center', alignItems: 'center',
  },
  clearPreviewText: { color: '#fff', fontSize: 13 },
  publishBtn: {
    backgroundColor: colors.primary, borderRadius: 24,
    paddingVertical: 16, alignItems: 'center', marginTop: 24,
  },
  publishBtnDisabled: { opacity: 0.5 },
  publishBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
