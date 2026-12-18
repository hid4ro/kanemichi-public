import { isDemo } from '../app-mode';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';

export const supabase = !isDemo && supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
    auth: { flowType: 'pkce', detectSessionInUrl: true },
  })
  : null;

// Auth Helpers
export type LoginProvider = 'google' | 'github';

export async function signInWith(
  provider: LoginProvider,
  client: { auth: Pick<SupabaseClient['auth'], 'signInWithOAuth'> } | null = supabase,
) {
  if (!client) throw new Error('Supabase is not configured');
  const { error } = await client.auth.signInWithOAuth({
    provider,
    options: { redirectTo: location.origin + location.pathname },
  });
  if (error) throw error;
}

export function displayName(user: { email?: string | null; user_metadata?: Record<string, unknown> }) {
  const metadata = user.user_metadata ?? {};
  for (const value of [metadata.full_name, metadata.name, metadata.user_name]) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return user.email?.split('@')[0] || 'ログイン中';
}

export const signOut = async () => {
  if (!supabase) return;
  return await supabase.auth.signOut();
};

export const getSession = async () => {
  if (!supabase) return { data: { session: null }, error: null };
  return await supabase.auth.getSession();
};

export const onAuthStateChange = (callback: (user: User | null) => void) => {
  if (!supabase) return () => {};
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
  return () => subscription.unsubscribe();
};

// Storage Helpers
export const uploadBackup = async (userId: string, data: any, onUploaded?: () => void) => {
  if (!supabase) throw new Error("Supabase is not configured");
  
  // Format current time as a sortable string like 2026-04-23T05-56-00
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, '-');
  const filename = `${userId}/backup_${timestamp}.json`;

  const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const uploadResult = await supabase.storage
    .from('kanemichi-backups')
    .upload(filename, file, { upsert: true });

  if (uploadResult.error) return uploadResult;
  onUploaded?.();

  // Upload first so failed writes never remove an existing snapshot.
  const bucket = supabase.storage.from('kanemichi-backups');
  while (true) {
    const { data, error } = await bucket.list(userId, {
      limit: 100,
      search: 'backup_',
      sortBy: { column: 'name', order: 'desc' },
    });
    if (error) throw error;
    const expired = data.slice(14).map(file => `${userId}/${file.name}`);
    if (!expired.length) break;
    const { data: removed, error: removeError } = await bucket.remove(expired);
    if (removeError) throw removeError;
    if (!removed.length) throw new Error('Expired backups could not be removed');
    if (data.length < 100) break;
  }

  return uploadResult;
};

export const listBackups = async (userId: string) => {
  if (!supabase) throw new Error("Supabase is not configured");
  const result = await supabase.storage.from('kanemichi-backups').list(userId, {
    limit: 100,
    sortBy: { column: 'name', order: 'desc' },
  });
  if (result.error) throw result.error;
  
  // Keep it sorted desc (newest first)
  return result.data.sort((a, b) => b.name.localeCompare(a.name));
};

export const downloadBackup = async (userId: string, filename?: string) => {
  if (!supabase) throw new Error("Supabase is not configured");
  
  let targetFile = filename;
  
  if (!targetFile) {
    // Get newest backup if no filename provided
    const backups = await listBackups(userId);
    if (!backups || backups.length === 0) {
      throw new Error("No backups found");
    }
    targetFile = `${userId}/${backups[0].name}`;
  } else {
    // Make sure it has userId prefix if it's just the basename
    if (!targetFile.startsWith(`${userId}/`)) {
      targetFile = `${userId}/${targetFile}`;
    }
  }

  return await supabase.storage
    .from('kanemichi-backups')
    .download(targetFile);
};
