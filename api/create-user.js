import { createClient } from '@supabase/supabase-js';

const json = (res, status, payload) => res.status(status).json(payload);

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });

  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !SUPABASE_SECRET_KEY) {
    return json(res, 503, { error: 'Environment Variables Supabase belum lengkap di Vercel.' });
  }

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return json(res, 401, { error: 'Login owner diperlukan.' });

  const body = req.body || {};
  const username = String(body.username || '').trim().toLowerCase();
  const displayName = String(body.displayName || username).trim().slice(0, 48);
  const password = String(body.password || '');

  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    return json(res, 400, { error: 'Username harus 3–24 karakter: huruf kecil, angka, atau underscore.' });
  }
  if (password.length < 10 || password.length > 72) {
    return json(res, 400, { error: 'Password harus 10–72 karakter.' });
  }
  if (!displayName) return json(res, 400, { error: 'Nama tampilan wajib diisi.' });

  const userClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData?.user) return json(res, 401, { error: 'Sesi login tidak valid. Login ulang.' });

  const { data: ownerProfile, error: ownerError } = await admin
  .from('profiles').select('is_owner').eq('id', authData.user.id).maybeSingle();
if (ownerError) return json(res, 500, { error: 'DB Error: ' + ownerError.message });
if (!ownerProfile?.is_owner) return json(res, 403, { error: 'Profil tidak ditemukan / bukan owner untuk ID: ' + authData.user.id });

  const email = `${username}@users.putxz.app`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username, display_name: displayName }
  });
  if (error) {
    const message = /already|registered|exists/i.test(error.message)
      ? 'Username sudah digunakan.'
      : error.message;
    return json(res, 400, { error: message });
  }

  // The auth.users trigger normally creates this profile. Upsert makes account creation resilient.
  const { error: profileError } = await admin.from('profiles').upsert({
    id: data.user.id,
    username,
    display_name: displayName,
    bio: '',
    is_owner: false
  }, { onConflict: 'id' });
  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return json(res, 500, { error: 'Akun dibuat tetapi profil gagal disiapkan: ' + profileError.message });
  }

  return json(res, 201, { ok: true, user: { id: data.user.id, username, displayName } });
}
