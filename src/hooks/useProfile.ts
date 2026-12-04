import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { Profile } from '../lib/types';

export function useProfile(userId?: string) {
  const { data, isLoading } = useQuery({
    queryKey: ['profile', userId],
    queryFn: async () => {
      if (!userId) return null;

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      return data as Profile;
    },
    enabled: !!userId,
  });

  return {
    profile: data,
    loading: isLoading,
  };
}
