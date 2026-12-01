import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return res.status(500).json({ error: 'SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur di Vercel.' });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Token otentikasi tidak ditemukan.' });
  }

  const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  try {
    const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
    if (userErr || !userData?.user) {
      return res.status(401).json({ error: 'Sesi tidak valid atau sudah kedaluwarsa.' });
    }

    const requesterId = userData.user.id;
    const { data: requesterProfile, error: profErr } = await adminClient
      .from('profiles')
      .select('id, is_owner')
      .eq('id', requesterId)
      .single();

    if (profErr || !requesterProfile?.is_owner) {
      return res.status(403).json({ error: 'Hanya owner yang boleh menghapus akun.' });
    }

    const rawTargetId = String(req.body?.userId || '').trim();
    const rawUsername = String(req.body?.username || '').trim().toLowerCase().replace(/^@/, '');

    let targetProfile = null;
    if (rawTargetId) {
      const { data } = await adminClient
        .from('profiles')
        .select('id, username, display_name, is_owner, avatar_path')
        .eq('id', rawTargetId)
        .maybeSingle();
      targetProfile = data;
    } else if (rawUsername) {
      const { data } = await adminClient
        .from('profiles')
        .select('id, username, display_name, is_owner, avatar_path')
        .eq('username', rawUsername)
        .maybeSingle();
      targetProfile = data;
    }

    if (!targetProfile) {
      return res.status(404).json({ error: 'Akun target tidak ditemukan.' });
    }

    if (targetProfile.id === requesterId) {
      return res.status(400).json({ error: 'Kamu tidak bisa menghapus akun owner sendiri yang sedang aktif.' });
    }

    if (targetProfile.is_owner) {
      return res.status(400).json({ error: 'Akun dengan status owner tidak bisa dihapus langsung lewat panel ini.' });
    }

    if (targetProfile.avatar_path) {
      await adminClient.storage.from('avatars').remove([targetProfile.avatar_path]).catch(() => {});
    }

    await adminClient.from('profiles').delete().eq('id', targetProfile.id).catch(() => {});

    const { error: deleteAuthErr } = await adminClient.auth.admin.deleteUser(targetProfile.id);
    if (deleteAuthErr) {
      return res.status(500).json({ error: `Gagal menghapus akun Auth: ${deleteAuthErr.message}` });
    }

    return res.status(200).json({
      ok: true,
      deleted: {
        id: targetProfile.id,
        username: targetProfile.username,
        displayName: targetProfile.display_name
      }
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Terjadi kesalahan server.' });
  }
}
