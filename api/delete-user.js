import { createClient } from '@supabase/supabase-js';

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di Vercel.');
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}

async function getCallerUser(admin, req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export default async function handler(req, res) {
  try {
    const admin = getSupabaseAdmin();
    const caller = await getCallerUser(admin, req);
    if (!caller) {
      return res.status(401).json({ error: 'Sesi tidak valid. Silakan login ulang.' });
    }

    const { data: callerProfile, error: profErr } = await admin
      .from('profiles')
      .select('id, is_owner')
      .eq('id', caller.id)
      .single();

    if (profErr || !callerProfile?.is_owner) {
      return res.status(403).json({ error: 'Hanya owner yang diizinkan mengelola akun.' });
    }

    if (req.method === 'GET') {
      const { data: users, error } = await admin
        .from('profiles')
        .select('id, username, display_name, avatar_path, is_owner, created_at')
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }
      return res.status(200).json({ users: users || [] });
    }

    if (req.method === 'POST') {
      const { userId, username } = req.body || {};
      const cleanUsername = String(username || '').trim().toLowerCase().replace(/^@/, '');

      let targetProfile = null;
      if (userId) {
        const { data, error } = await admin
          .from('profiles')
          .select('id, username, display_name, is_owner')
          .eq('id', userId)
          .maybeSingle();
        if (error) return res.status(500).json({ error: error.message });
        targetProfile = data;
      } else if (cleanUsername) {
        const { data, error } = await admin
          .from('profiles')
          .select('id, username, display_name, is_owner')
          .eq('username', cleanUsername)
          .maybeSingle();
        if (error) return res.status(500).json({ error: error.message });
        targetProfile = data;
      } else {
        return res.status(400).json({ error: 'Pilih akun atau masukkan username target.' });
      }

      if (!targetProfile) {
        return res.status(404).json({ error: 'Akun target tidak ditemukan.' });
      }
      if (targetProfile.id === caller.id || targetProfile.is_owner) {
        return res.status(400).json({ error: 'Akun owner tidak dapat dihapus.' });
      }

      const targetId = targetProfile.id;

      // Bersihkan data terkait secara aman dengan await (tanpa .catch pada query builder)
      const cleanupOps = [
        admin.from('message_reactions').delete().eq('user_id', targetId),
        admin.from('messages').delete().eq('sender_id', targetId),
        admin.from('status_views').delete().eq('viewer_id', targetId),
        admin.from('status_updates').delete().eq('user_id', targetId),
        admin.from('friendships').delete().or(`user_one.eq.${targetId},user_two.eq.${targetId}`),
        admin.from('friend_requests').delete().or(`requester_id.eq.${targetId},addressee_id.eq.${targetId}`),
        admin.from('blocked_users').delete().or(`blocker_id.eq.${targetId},blocked_id.eq.${targetId}`),
        admin.from('calls').delete().or(`caller_id.eq.${targetId},callee_id.eq.${targetId}`),
        admin.from('conversations').delete().or(`user_one.eq.${targetId},user_two.eq.${targetId}`),
        admin.from('sticker_items').delete().eq('owner_id', targetId),
        admin.from('sticker_packs').delete().eq('owner_id', targetId),
        admin.from('profiles').delete().eq('id', targetId)
      ];

      for (const op of cleanupOps) {
        const { error } = await op;
        if (error && !/does not exist|relation/i.test(error.message || '')) {
          console.warn('Cleanup warning:', error.message);
        }
      }

      const { error: delAuthErr } = await admin.auth.admin.deleteUser(targetId);
      if (delAuthErr) {
        return res.status(500).json({ error: delAuthErr.message || 'Gagal menghapus user auth.' });
      }

      return res.status(200).json({
        ok: true,
        deleted: { id: targetId, username: targetProfile.username, display_name: targetProfile.display_name }
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Terjadi kesalahan server.' });
  }
}
