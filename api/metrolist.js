export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const action = String(req.query.action || 'home');
  const q = String(req.query.q || '').trim();
  const videoId = String(req.query.videoId || '').trim();

  const YTM_CONTEXT = {
    client: {
      clientName: 'WEB_REMIX',
      clientVersion: '1.20241127.01.00',
      hl: 'id',
      gl: 'ID'
    }
  };

  try {
    if (action === 'search' || action === 'home') {
      const queryText = action === 'home'
        ? (q || 'lagu indonesia hits populer santai')
        : q;

      const ytRes = await fetch('https://music.youtube.com/youtubei/v1/search?prettyPrint=false', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        body: JSON.stringify({
          context: YTM_CONTEXT,
          query: queryText,
          params: 'EgWKAQIIAWoKEAMQBBAJEAoQBQ%3D%3D' // Filter khusus Songs di YouTube Music (Metrolist style)
        })
      });

      const data = await ytRes.json();
      const tracks = [];
      const seen = new Set();

      const walk = (node) => {
        if (!node || typeof node !== 'object') return;
        if (node.musicResponsiveListItemRenderer) {
          const item = node.musicResponsiveListItemRenderer;
          const vid = item.playlistItemData?.videoId
            || item.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint?.watchEndpoint?.videoId;
          if (vid && !seen.has(vid)) {
            seen.add(vid);
            const cols = item.flexColumns || [];
            const title = cols[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs?.[0]?.text || 'Tanpa Judul';
            const artistRuns = cols[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
            const artist = artistRuns.map(r => r.text).join('').split('•')[0].trim() || 'Artis';
            const thumbs = item.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [];
            const cover = thumbs[thumbs.length - 1]?.url || '';
            tracks.push({ id: vid, title, artist, cover });
          }
        }
        for (const key of Object.keys(node)) {
          if (Array.isArray(node[key])) node[key].forEach(walk);
          else if (typeof node[key] === 'object') walk(node[key]);
        }
      };

      walk(data);
      return res.status(200).json({ tracks: tracks.slice(0, 24) });
    }

    if (action === 'stream') {
      if (!videoId) return res.status(400).json({ error: 'videoId wajib diisi' });

      // Client ANDROID_MUSIC seperti di Metrolist untuk mengambil direct audio stream
      const playerRes = await fetch('https://music.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'com.google.android.apps.youtube.music/7.11.50 (Linux; U; Android 14)'
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'ANDROID_MUSIC',
              clientVersion: '7.11.50',
              androidSdkVersion: 34,
              hl: 'id',
              gl: 'ID'
            }
          },
          videoId
        })
      });

      const playerData = await playerRes.json();
      const formats = playerData?.streamingData?.adaptiveFormats || [];
      const audioFormats = formats
        .filter(f => String(f.mimeType || '').startsWith('audio/') && f.url)
        .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));

      if (!audioFormats.length) {
        return res.status(404).json({ error: 'Stream audio tidak tersedia untuk lagu ini.' });
      }

      return res.status(200).json({
        url: audioFormats[0].url,
        mimeType: audioFormats[0].mimeType,
        durationSeconds: Number(playerData?.videoDetails?.lengthSeconds || 0)
      });
    }

    return res.status(400).json({ error: 'Action tidak dikenal' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Gagal menghubungi API Metrolist/YTM' });
  }
}
