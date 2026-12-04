import { Database } from '../types/supabase';

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];

export type Post = Tables<'posts'>;
export type Profile = Tables<'profiles'>;
export type Comment = Tables<'comments'>;
export type Vote = Tables<'votes'>;
export type UserRole = Tables<'user_roles'>;
