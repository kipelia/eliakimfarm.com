import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'missing-anon-key',
);

async function currentProfile() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) return null;
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  return { ...user, role: profile?.role || 'viewer', name: user.user_metadata?.full_name || user.email };
}

export const auth = {
  getUser: currentProfile,
  async signInWithRedirect() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  },
  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },
};

export const api = {
  async get(path: string, options?: { params?: Record<string, string> }) {
    if (path !== '/api/records') throw new Error('Unknown API endpoint');
    const kind = options?.params?.kind || 'herd';
    const { data, error } = await supabase
      .from('dairy_records')
      .select('*')
      .eq('kind', kind)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return { data: { records: data || [] } };
  },

  async post(path: string, body: any) {
    if (path === '/api/records') {
      const profile = await currentProfile();
      if (!profile || !['owner', 'admin'].includes(profile.role)) {
        throw new Error('Administrator access required');
      }
      const { data, error } = await supabase
        .from('dairy_records')
        .insert({
          user_id: profile.id,
          kind: body.kind,
          name: body.record.name,
          tag: body.record.tag || '',
          date: body.record.date || null,
          quantity: body.record.quantity || '',
          unit: body.record.unit || '',
          amount: body.record.amount || '',
          notes: body.record.notes || '',
        })
        .select()
        .single();
      if (error) throw error;
      return { data: { record: data } };
    }

    if (path === '/api/assistant/chat') {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Please sign in again.');
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Assistant request failed');
      return { data: result };
    }
    throw new Error('Unknown API endpoint');
  },

  async delete(path: string) {
    const id = decodeURIComponent(path.replace('/api/records/', ''));
    const profile = await currentProfile();
    if (!profile || !['owner', 'admin'].includes(profile.role)) {
      throw new Error('Administrator access required');
    }
    const { error } = await supabase.from('dairy_records').delete().eq('id', id);
    if (error) throw error;
    return { data: { deleted: true } };
  },
};
