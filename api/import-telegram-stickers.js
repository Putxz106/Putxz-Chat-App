import { createClient } from '@supabase/supabase-js';

const send = (res, status, body) => res.status(status).json(body);

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, TELEGRAM_BOT_TOKEN } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !SUPABASE_SECRET_KEY) return send(res, 503, { error: 'Konfigurasi Supabase belum lengkap.' });
  if (!TELEGRAM_BOT_TOKEN) return send(res, 503, { error: 'TELEGRAM_BOT_TOKEN belum diisi di Vercel Environment Variables.' });

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return send(res, 401, { error: 'Login diperlukan.' });
  const packName = String(req.body?.name || '').trim().replace(/^https?:\/\/(www\.)?t\.me\/addstickers\//i, '').replace(/[/?#].*$/, '');
  if (!/^[A-Za-z0-9_]{3,64}$/.test(packName)) return send(res, 400, { error: 'Masukkan link paket t.me/addstickers/NamaPaket atau nama paket yang valid.' });

  const userClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData?.user) return send(res, 401, { error: 'Sesi login tidak valid.' });

  const { data: setResult } = await admin.from('sticker_packs').insert({
    owner_id: authData.user.id,
    title: packName,
    source: 'telegram'
  }).select('id').single();
  if (!setResult) return send(res, 500, { error: 'Gagal membuat paket stiker.' });

  try {
    const tg = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getStickerSet?name=${encodeURIComponent(packName)}`);
    const tgJson = await tg.json();
    if (!tg.ok || !tgJson.ok) throw new Error(tgJson.description || 'Paket Telegram tidak ditemukan atau bot token salah.');
    const stickers = (tgJson.result.stickers || []).filter(s => !s.is_animated && !s.is_video).slice(0, 24);
    if (!stickers.length) throw new Error('Paket tidak memiliki stiker statis yang didukung.');

    const rows = [];
    for (let offset = 0; offset < stickers.length; offset += 4) {
      const batch = stickers.slice(offset, offset + 4);
      const results = await Promise.all(batch.map(async (sticker, localIndex) => {
        try {
          const fileResp = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${encodeURIComponent(sticker.file_id)}`);
          const fileJson = await fileResp.json();
          if (!fileResp.ok || !fileJson.ok || !fileJson.result?.file_path) return null;
          const download = await fetch(`https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${fileJson.result.file_path}`);
          if (!download.ok) return null;
          const bytes = new Uint8Array(await download.arrayBuffer());
          if (bytes.byteLength > 1_500_000) return null;
          const ext = fileJson.result.file_path.toLowerCase().endsWith('.png') ? 'png' : 'webp';
          const index = offset + localIndex;
          const path = `${authData.user.id}/${setResult.id}/${index}.${ext}`;
          const { error: uploadError } = await admin.storage.from('stickers').upload(path, bytes, {
            contentType: ext === 'png' ? 'image/png' : 'image/webp', upsert: true
          });
          if (uploadError) return null;
          return { pack_id: setResult.id, owner_id: authData.user.id, storage_path: path, emoji: sticker.emoji || '🙂' };
        } catch { return null; }
      }));
      rows.push(...results.filter(Boolean));
    }
    if (!rows.length) throw new Error('Tidak ada file stiker yang berhasil diunduh. Coba paket statis lain.');
    const { error: insertError } = await admin.from('sticker_items').insert(rows);
    if (insertError) throw insertError;
    return send(res, 200, { ok: true, packId: setResult.id, title: tgJson.result.title, count: rows.length });
  } catch (error) {
    await admin.from('sticker_packs').delete().eq('id', setResult.id);
    return send(res, 400, { error: error.message || 'Impor stiker gagal.' });
  }
}
