const ALLOWED_ACTIONS = new Set(['search', 'stream']);

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const action = String(req.query.action || 'search');
  if (!ALLOWED_ACTIONS.has(action)) return res.status(400).json({ error: 'Action musik tidak dikenal.' });

  const bridge = process.env.METROLIST_API_URL;
  if (!bridge) {
    return res.status(503).json({
      error: 'Backend InnerTubeX belum dipasang. Library Metrolist adalah library Kotlin/JVM, bukan endpoint REST siap pakai. Deploy bridge Kotlin terpisah lalu isi METROLIST_API_URL di Vercel.'
    });
  }

  try {
    const base = new URL(bridge);
    if (!['https:', 'http:'].includes(base.protocol)) throw new Error('URL backend harus HTTP(S).');
    const target = new URL(action === 'search' ? '/search' : '/stream', base);
    if (action === 'search') {
      const q = String(req.query.q || '').trim().slice(0, 160);
      if (!q) return res.status(400).json({ error: 'Parameter q wajib diisi.' });
      target.searchParams.set('q', q);
    } else {
      const id = String(req.query.id || '').trim().slice(0, 160);
      if (!id) return res.status(400).json({ error: 'Parameter id wajib diisi.' });
      target.searchParams.set('id', id);
    }

    const upstream = await fetch(target, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(18000)
    });
    const body = await upstream.text();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json; charset=utf-8');
    return res.status(upstream.status).send(body);
  } catch (error) {
    return res.status(502).json({ error: error.message || 'Tidak dapat menghubungi backend musik.' });
  }
}
