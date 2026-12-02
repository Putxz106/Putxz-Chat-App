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
          params: 'EgWKAQIIAWoKEAMQBBAJEAoQBQ%3D%3D'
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

      // 1. Coba client IOS InnerTube (tidak butuh PO Token di banyak region)
      try {
        const iosRes = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'com.google.ios.youtube/19.29.1 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X;)'
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: 'IOS',
                clientVersion: '19.29.1',
                deviceMake: 'Apple',
                deviceModel: 'iPhone16,2',
                osName: 'iPhone',
                osVersion: '17.5.1.21F90',
                hl: 'id',
                gl: 'ID'
              }
            },
            videoId
          })
        });
        const iosData = await iosRes.json();
        const formats = [
          ...(iosData?.streamingData?.adaptiveFormats || []),
          ...(iosData?.streamingData?.formats || [])
        ];
        const audio = formats
          .filter(f => String(f.mimeType || '').startsWith('audio/') && f.url)
          .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0];
        if (audio?.url) {
          return res.status(200).json({ url: audio.url, mimeType: audio.mimeType });
        }
      } catch {}

      // 2. Fallback Piped API instances (standar fallback open-source Metrolist)
      const pipedInstances = [
        'https://pipedapi.kavin.rocks',
        'https://pipedapi.tokhmi.xyz',
        'https://pipedapi.syncpundit.io',
        'https://api.piped.projectsegfau.lt',
        'https://pipedapi.in.projectsegfau.lt'
      ];

      for (const base of pipedInstances) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4500);
          const pRes = await fetch(`${base}/streams/${encodeURIComponent(videoId)}`, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0' } }); clearTimeout(timer); if (!pRes.ok) continue; const pData = await pRes.json(); const streams = (pData.audioStreams \vert{}\vert{} []) .filter(s => s.url) .sort((a, b) => (b.bitrate \vert{}\vert{} 0) - (a.bitrate \vert{}\vert{} 0)); if (streams.length) { return res.status(200).json({ url: streams[0].url, mimeType: streams[0].mimeType \vert{}\vert{} 'audio/mp4' }); } } catch {} }  // 3. Fallback Invidious API instances const invidiousInstances = [ 'https://inv.nadeko.net', 'https://invidious.nerdvpn.de', 'https://yt.artemislena.eu' ];  for (const base of invidiousInstances) { try { const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 4500); const iRes = await fetch(`${base}/api/v1/videos/${encodeURIComponent(videoId)}`, { signal: controller.signal }); clearTimeout(timer); if (!iRes.ok) continue; const iData = await iRes.json(); const formats = (iData.adaptiveFormats \vert{}\vert{} []) .filter(f => String(f.type \vert{}\vert{} '').startsWith('audio/') && f.url) .sort((a, b) => Number(b.bitrate \vert{}\vert{} 0) - Number(a.bitrate \vert{}\vert{} 0)); if (formats.length) { return res.status(200).json({ url: formats[0].url, mimeType: formats[0].type }); } } catch {} }  return res.status(404).json({ error: 'Stream audio sedang sibuk untuk lagu ini, coba lagu lain.' }); }  return res.status(400).json({ error: 'Action tidak dikenal' }); } catch (err) { return res.status(500).json({ error: err.message \vert{}\vert{} 'Gagal menghubungi API Metrolist' }); } } ```  ---  ### 2. Full `app.js` Lengkap 100\% (Semua Fitur Utuh + Dashboard Lagu Auralys)  Ganti seluruh isi **`app.js`** di repo `Putxz-Chat-App` dengan kode lengkap di bawah ini:  ```javascript import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2';  const $ = (id) => document.getElementById(id); const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch])); const initials = (name = 'U') => String(name).trim().slice(0, 1).toUpperCase() \vert{}\vert{} 'U'; const usernameEmail = (username) => `${String(username).trim().toLowerCase()}@users.putxz.app`;
const timeLabel = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(d);
};
const lastSeenLabel = (value) => {
  if (!value) return 'Terakhir dilihat disembunyikan';
  const date = new Date(value);
  const now = new Date();
  if (Number.isNaN(date.getTime())) return 'Offline';
  const sameDay = date.toDateString() === now.toDateString();
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (sameDay) return `Terakhir dilihat ${timeLabel(value)}`;
  if (date.toDateString() === yesterday.toDateString()) return `Terakhir dilihat kemarin ${timeLabel(value)}`;
  return `Terakhir dilihat ${new Intl.DateTimeFormat('id-ID', { day:'2-digit', month:'2-digit', year:'numeric' }).format(date)}`;
};
const dateTimeLabel = (value) => new Intl.DateTimeFormat('id-ID', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }).format(new Date(value));

const SVG_MIC = `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`;
const SVG_SEND = `<svg class="ui-svg" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
const SVG_PHONE = `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
const SVG_VIDEO = `<svg class="ui-svg" viewBox="0 0 24 24"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`;
const SVG_GALLERY = `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3" ry="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`;
const SVG_CLIP = `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`;
const SVG_SCREEN = `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
const SVG_CLOCK = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
const SVG_MUSIC = `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;

let supabase;
let publicSupabaseConfig = { url: '', key: '' };
let session;
let me;
let profile;
let friends = [];
let blockedIds = new Set();
let currentChat = null;
let currentConversationId = null;
let messageChannel = null;
let typingChannel = null;
let typingHideTimer = null;
let friendChannel = null;
let callInboxChannel = null;
let globalMessageChannel = null;
let currentMessages = [];
let pendingMessages = [];
let pendingFlushRunning = false;
let renderQueueChain = Promise.resolve();
let lastRenderedSignature = '';
let replyTarget = null;
let recorder = null;
let recordingMicPipeline = null;
let recordingChunks = [];
let recordingTimer = null;
let recordingStartedAt = 0;
let recordingCanceled = false;
let activeCall = null;
let incomingCall = null;
let callDurationTimer = null;
let searchTimer = null;
let heartbeatTimer = null;
let visibilityHandler = null;
let pageHideHandler = null;
let focusHandler = null;
let activeView = 'chats';
let friendRequestRows = [];
let stickerItems = [];
let stickerPacks = [];
let lastTypingAt = 0;
let statusViewerState = null;
let inChatSearchQuery = '';
let showArchivedChats = false;

let ownerAccountsCache = [];
let selectedDeleteAccountId = '';

let callRowsCache = [];
let callSelectMode = false;
let selectedCallIds = new Set();

let ringtoneInterval = null;
let activeRingAudio = null;
let nativeChannelsReady = false;

// STATE DASHBOARD LAGU (AURALYS + METROLIST API)
let musicDashboardOpen = false;
let musicSubTab = 'home';
let musicMoodFilter = 'Bersantai';
let musicTracks = [];
let musicQueue = [];
let musicCurrentTrack = null;
let musicIsPlaying = false;
let musicAudioEl = null;

const THEMES = [
  ['liquid-glass','Liquid Glass','Frosted glass, blur, clean surfaces'],
  ['material-you','Material You','Soft rounded adaptive components'],
  ['hand-drawn','Hand-drawn','Sketched borders and playful tilt'],
  ['y2k-chrome','Y2K Chrome','Glossy metallic surfaces'],
  ['bauhaus','Bauhaus','Geometric, bold and structured'],
  ['pixel-art','Pixel Art','Retro pixel edges and mono font'],
  ['aurora-gradient','Aurora Gradient','Soft color haze and translucent cards'],
  ['vaporwave','Vaporwave','Pastel neon and gradient accents'],
  ['manga','Manga','Ink outlines and comic panels'],
  ['neo-brutalism','Neo-brutalism','Heavy borders and hard shadows'],
  ['claymorphism','Claymorphism','Soft raised clay surfaces'],
  ['neumorphism','Neumorphism','Inset and extruded soft UI']
];

function parseStatusReply(body = '') {
  const str = String(body || '');
  const withIdAndIdx = str.match(/^\[STATUS_REPLY:([^|\]]*)\|(\d+)\|([^\]]*)\]\n([\s\S]*)$/);
  if (withIdAndIdx) {
    return {
      statusId: withIdAndIdx[1].trim(),
      statusIndex: Number(withIdAndIdx[2]),
      snippet: withIdAndIdx[3] || 'Status',
      text: withIdAndIdx[4]
    };
  }
  const withId = str.match(/^\[STATUS_REPLY:([^|\]]+)\|([^\]]*)\]\n([\s\S]*)$/);
  if (withId) {
    return { statusId: withId[1].trim(), statusIndex: -1, snippet: withId[2] || 'Status', text: withId[3] };
  }
  const legacy = str.match(/^\[STATUS_REPLY:([^\]]+)\]\n([\s\S]*)$/);
  if (legacy) {
    return { statusId: '', statusIndex: -1, snippet: legacy[1], text: legacy[2] };
  }
  return null;
}

/* ============================================================================
   MOBILE FIT, SCROLL FIX SEMUA DEVICE, BOTTOM-NAV 5 KOLOM & DASHBOARD LAGU
   ============================================================================ */
function ensureResponsiveThemeStyles() {
  if (document.getElementById('putxz-theme-viewport-fix')) return;
  const style = document.createElement('style');
  style.id = 'putxz-theme-viewport-fix';
  style.textContent = `
    *, *::before, *::after { box-sizing: border-box; }
    html { width: 100%; max-width: 100vw; overflow-x: hidden; margin: 0; padding: 0; }
    body {
      width: 100%; max-width: 100vw; min-height: 100dvh;
      overflow-x: hidden; overflow-y: auto;
      -webkit-overflow-scrolling: touch; touch-action: pan-y;
      margin: 0; padding: 0;
    }

    .field-select, select.field-select {
      appearance: none; -webkit-appearance: none;
      background-color: var(--surface-2, rgba(128,128,128,0.12)) !important;
      color: var(--text, inherit) !important;
      border: 1px solid var(--border, rgba(128,128,128,0.25)) !important;
      border-radius: var(--radius, 14px) !important;
      padding: 12px 14px !important;
      font-family: inherit !important; font-size: 0.94rem !important;
      width: 100%; max-width: 100%;
    }
    .field-select option { background-color: var(--surface, #1c1a24); color: var(--text, #f5f5f7); }

    .owner-account-browser {
      display: flex; flex-direction: column; gap: 8px;
      max-height: 260px; overflow-y: auto; overflow-x: hidden;
      -webkit-overflow-scrolling: touch; touch-action: pan-y;
      width: 100%; max-width: 10
