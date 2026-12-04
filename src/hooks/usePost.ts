import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { Post } from '../lib/types';

export function usePost(slug: string) {
  const { data, isLoading } = useQuery({
    queryKey: ['post', slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*, profiles(display_name)')
        .eq('slug', slug)
        .eq('published', true)
        .single();

      if (error) throw error;
      return data as Post & { profiles: { display_name: string } };
    },
    enabled: !!slug,
  });

  return {
    post: data,
    loading: isLoading,
  };
}
