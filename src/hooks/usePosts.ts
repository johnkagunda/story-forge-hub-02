import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { Post } from '../lib/types';

export function usePosts(searchQuery?: string) {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['posts', searchQuery],
    queryFn: async () => {
      let query = supabase
        .from('posts')
        .select('*, profiles(display_name)')
        .eq('published', true)
        .order('created_at', { ascending: false });

      if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,content.ilike.%${searchQuery}%`);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as (Post & { profiles: { display_name: string } })[];
    },
  });

  return {
    posts: data,
    loading: isLoading,
    refetch,
  };
}
