import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2';

const $ = (id) => document.getElementById(id);
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
const initials = (name = 'U') => String(name).trim().slice(0, 1).toUpperCase() || 'U';
const usernameEmail = (username) => `${String(username).trim().toLowerCase()}@users.putxz.app`;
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
let musicSubTab = 'home'; // 'home' | 'explore' | 'library'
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
   STYLES: BOTTOM-NAV 5 KOLOM + DASHBOARD LAGU AURALYS
   ============================================================================ */
function ensureResponsiveThemeStyles() {
  if (document.getElementById('putxz-theme-viewport-fix')) return;
  const style = document.createElement('style');
  style.id = 'putxz-theme-viewport-fix';
  style.textContent = `
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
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
      width: 100%; padding: 8px; border-radius: var(--radius, 14px);
      background: var(--surface-2, rgba(128,128,128,0.1));
      border: 1px solid var(--border, rgba(128,128,128,0.22));
    }
    .owner-account-item {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      width: 100%; text-align: left; padding: 10px 12px;
      border-radius: calc(var(--radius, 14px) - 2px);
      background: var(--surface, rgba(255,255,255,0.04));
      color: var(--text, inherit);
      border: 1px solid var(--border, rgba(128,128,128,0.18)); cursor: pointer;
    }
    .owner-account-item.selected {
      border-color: var(--accent, #7c4dff);
      background: color-mix(in srgb, var(--accent, #7c4dff) 16%, var(--surface, transparent));
      box-shadow: 0 0 0 1px var(--accent, #7c4dff);
    }
    .owner-account-left { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
    .owner-account-meta { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .owner-account-meta strong { font-size: 0.92rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .owner-account-meta small { font-size: 0.78rem; color: var(--muted, #9a96a6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .owner-account-badge {
      font-size: 0.72rem; font-weight: 600; padding: 4px 9px; border-radius: 999px;
      background: var(--surface-2, rgba(128,128,128,0.16));
      border: 1px solid var(--border, rgba(128,128,128,0.22)); flex-shrink: 0;
    }
    .owner-account-item.selected .owner-account-badge {
      background: var(--accent, #7c4dff); color: #fff; border-color: var(--accent, #7c4dff);
    }
    .sound-icon-chip {
      width: 36px; height: 36px; border-radius: 999px;
      display: inline-flex; align-items: center; justify-content: center;
      background: var(--surface-2, rgba(128,128,128,0.18));
      border: 1px solid var(--border, rgba(128,128,128,0.22)); font-size: 0.95rem; flex-shrink: 0;
    }
    .sound-picker-trigger {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      width: 100%; text-align: left; padding: 11px 14px;
      border-radius: var(--radius, 14px);
      background: var(--surface-2, rgba(128,128,128,0.12));
      color: var(--text, inherit);
      border: 1px solid var(--border, rgba(128,128,128,0.25)); cursor: pointer;
    }

    #app-shell {
      position: relative !important; width: 100% !important; max-width: 100vw !important;
      min-height: var(--vvh, 100dvh) !important; display: flex !important; flex-direction: column !important;
    }
    #app-shell .topbar {
      position: sticky !important; top: 0 !important; z-index: 20 !important;
      width: 100% !important; padding-left: 14px !important; padding-right: 14px !important;
      padding-top: max(10px, env(safe-area-inset-top, 10px));
    }
    #app-shell .view {
      width: 100% !important; flex: 1 1 auto !important;
      padding-left: 14px !important; padding-right: 14px !important; padding-bottom: 104px !important;
    }

    /* BOTTOM-NAV 5 KOLOM (CHAT, STATUS, LAGU DI TENGAH, RIWAYAT CALL, PENGATURAN) */
    #app-shell .bottom-nav {
      position: fixed !important; left: 0 !important; right: 0 !important; bottom: 0 !important;
      width: 100% !important; max-width: 100vw !important;
      display: grid !important; grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
      align-items: center !important; gap: 2px !important;
      padding: 8px 6px max(10px, env(safe-area-inset-bottom, 10px)) !important;
      border-radius: 0 !important; z-index: 30 !important;
    }
    #app-shell .bottom-nav .nav-item {
      width: 100% !important; min-width: 0 !important; margin: 0 !important; padding: 7px 2px !important;
      display: flex !important; flex-direction: column !important; align-items: center !important;
      justify-content: center !important; gap: 3px !important; overflow: hidden !important;
    }
    #app-shell .bottom-nav .nav-item span,
    #app-shell .bottom-nav .nav-item small {
      display: block !important; width: 100% !important; text-align: center !important;
      white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;
      font-size: 0.68rem !important;
    }
    #nav-music-center {
      background: linear-gradient(135deg, rgba(236,72,153,0.18), rgba(124,77,255,0.22)) !important;
      border: 1px solid rgba(236,72,153,0.35) !important;
      border-radius: 16px !important;
      color: var(--accent, #ec4899) !important;
    }

    /* ========================================================================
       DASHBOARD LAGU TERPISAH (GAYA AURALYS + API METROLIST)
       ======================================================================== */
    #music-dashboard {
      position: fixed; inset: 0;
      top: var(--vvt, 0px); height: var(--vvh, 100dvh);
      width: 100%; max-width: 100vw;
      background: radial-gradient(circle at top right, #2a1822 0%, #141118 48%, #0d0b10 100%);
      color: #f7f4f8;
      display: flex; flex-direction: column;
      z-index: 50; overflow: hidden;
      font-family: inherit;
    }
    #music-dashboard.hidden { display: none !important; }
    .music-topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: max(12px, env(safe-area-inset-top, 12px)) 16px 10px;
      flex-shrink: 0;
    }
    .music-topbar-left { display: flex; align-items: center; gap: 10px; }
    .music-back-chat-btn {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 8px 12px; border-radius: 999px;
      background: rgba(255,255,255,0.09); border: 1px solid rgba(255,255,255,0.15);
      color: #fff; font-size: 0.8rem; font-weight: 600; cursor: pointer;
    }
    .music-brand-title {
      font-size: 1.45rem; font-weight: 700; letter-spacing: -0.02em; margin: 0;
    }
    .music-topbar-actions { display: flex; align-items: center; gap: 8px; }
    .music-icon-pill {
      width: 36px; height: 36px; border-radius: 999px;
      background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12);
      color: #e6dfe8; display: inline-flex; align-items: center; justify-content: center;
      cursor: pointer; font-size: 0.95rem;
    }
    .music-mood-strip {
      display: flex; align-items: center; gap: 8px;
      padding: 4px 16px 12px; overflow-x: auto; scrollbar-width: none; flex-shrink: 0;
    }
    .music-mood-strip::-webkit-scrollbar { display: none; }
    .music-mood-chip {
      padding: 7px 14px; border-radius: 999px;
      background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.11);
      color: #d6ced9; font-size: 0.8rem; font-weight: 500; white-space: nowrap; cursor: pointer;
    }
    .music-mood-chip.active {
      background: rgba(236, 72, 153, 0.25); border-color: #ec4899; color: #fff;
    }
    .music-scroll-body {
      flex: 1 1 auto; min-height: 0; overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: 0 16px 165px;
    }
    .music-search-box {
      display: flex; gap: 8px; margin-bottom: 14px;
    }
    .music-search-box input {
      flex: 1; padding: 11px 14px; border-radius: 14px;
      background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14);
      color: #fff; font-size: 0.9rem; outline: none;
    }
    .music-search-box button {
      padding: 0 16px; border-radius: 14px; border: none;
      background: linear-gradient(135deg, #ec4899, #8b5cf6);
      color: #fff; font-weight: 600; cursor: pointer;
    }
    .music-sec-title {
      font-size: 1.15rem; font-weight: 700; margin: 6px 0 12px;
      display: flex; align-items: center; justify-content: space-between;
    }
    .music-quick-grid {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px; margin-bottom: 20px;
    }
    .music-quick-card {
      background: transparent; border: none; padding: 0; text-align: left;
      color: #f7f4f8; cursor: pointer; min-width: 0;
    }
    .music-quick-cover {
      width: 100%; aspect-ratio: 1 / 1; border-radius: 14px;
      overflow: hidden; background: rgba(255,255,255,0.08);
      position: relative; margin-bottom: 6px;
      border: 1px solid rgba(255,255,255,0.1);
    }
    .music-quick-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .music-quick-card strong {
      display: block; font-size: 0.78rem; font-weight: 600;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .music-quick-card small {
      display: block; font-size: 0.68rem; color: #a79eab;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .music-shuffle-tile {
      width: 100%; aspect-ratio: 1 / 1; border-radius: 14px;
      background: rgba(236, 72, 153, 0.14); border: 1px solid rgba(236,72,153,0.3);
      display: grid; grid-template-columns: repeat(3, 1fr); place-items: center;
      padding: 18px; color: #f472b6;
    }
    .music-shuffle-tile span {
      width: 9px; height: 9px; border-radius: 999px; background: currentColor;
    }
    .music-community-card {
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 18px; padding: 12px; display: flex; flex-direction: column; gap: 10px;
    }
    .music-track-row {
      display: flex; align-items: center; gap: 10px; padding: 6px;
      border-radius: 12px; cursor: pointer;
    }
    .music-track-row:active, .music-track-row.playing {
      background: rgba(236,72,153,0.16);
    }
    .music-track-row img {
      width: 44px; height: 44px; border-radius: 10px; object-fit: cover; flex-shrink: 0;
    }
    .music-track-meta { flex: 1; min-width: 0; }
    .music-track-meta strong {
      display: block; font-size: 0.86rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .music-track-meta small {
      display: block; font-size: 0.74rem; color: #a79eab; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }

    /* FLOATING MINI PLAYER + GLASS BOTTOM BAR LAGU */
    .music-floating-dock {
      position: fixed; left: 12px; right: 12px;
      bottom: max(10px, env(safe-area-inset-bottom, 10px));
      display: flex; flex-direction: column; gap: 8px; z-index: 55;
    }
    .music-mini-player {
      display: flex; align-items: center; gap: 10px;
      padding: 8px 12px; border-radius: 18px;
      background: rgba(36, 26, 36, 0.88);
      backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
      border: 1px solid rgba(255,255,255,0.16);
      box-shadow: 0 10px 28px rgba(0,0,0,0.45);
    }
    .music-mini-player.hidden { display: none !important; }
    .music-mini-player img {
      width: 40px; height: 40px; border-radius: 10px; object-fit: cover; flex-shrink: 0;
    }
    .music-mini-info { flex: 1; min-width: 0; }
    .music-mini-info strong {
      display: block; font-size: 0.84rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .music-mini-info small {
      display: block; font-size: 0.72rem; color: #cbbec9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .music-mini-controls { display: flex; align-items: center; gap: 6px; }
    .music-ctrl-btn {
      width: 34px; height: 34px; border-radius: 999px; border: none;
      background: rgba(255,255,255,0.12); color: #fff;
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .music-ctrl-btn.primary { background: #ec4899; }
    .music-glass-nav {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;
      padding: 6px; border-radius: 999px;
      background: rgba(28, 22, 30, 0.85);
      backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
      border: 1px solid rgba(255,255,255,0.14);
    }
    .music-nav-tab {
      padding: 8px 6px; border-radius: 999px; border: none;
      background: transparent; color: #b9aebc;
      font-size: 0.76rem; font-weight: 600;
      display: flex; flex-direction: column; align-items: center; gap: 2px; cursor: pointer;
    }
    .music-nav-tab.active {
      background: rgba(236, 72, 153, 0.25); color: #f9a8d4;
    }

    #settings-content, .settings-card { width: 100% !important; max-width: 100% !important; min-width: 0 !important; }
    .settings-row { width: 100%; max-width: 100%; min-width: 0; gap: 10px; }
    .settings-row > div { min-width: 0; flex: 1; }
    .theme-grid { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 10px !important; width: 100% !important; }
    .theme-choice { width: 100% !important; min-width: 0 !important; padding: 12px !important; }

    #chat-screen {
      position: fixed !important; left: 0 !important; right: 0 !important; width: 100% !important;
      top: var(--vvt, 0px) !important; height: var(--vvh, 100dvh) !important; max-height: var(--vvh, 100dvh) !important;
      display: flex !important; flex-direction: column !important; overflow: hidden !important; z-index: 40;
    }
    #chat-screen.hidden, #app-shell.hidden { display: none !important; }
    #chat-screen .chat-header { width: 100% !important; flex-shrink: 0 !important; padding-top: max(10px, env(safe-area-inset-top, 10px)) !important; }
    #chat-screen #in-chat-search-bar { width: 100% !important; flex-shrink: 0 !important; }
    #chat-screen #chat-message-list {
      width: 100% !important; flex: 1 1 0% !important; min-height: 0 !important; height: 0 !important;
      overflow-y: scroll !important; overflow-x: hidden !important; -webkit-overflow-scrolling: touch !important;
      padding-bottom: 14px !important;
    }
    #chat-screen #reply-bar, #chat-screen #recording-bar { width: 100% !important; flex-shrink: 0 !important; }
    #chat-screen .composer-wrap, #chat-screen #composer {
      width: 100% !important; flex-shrink: 0 !important; padding-bottom: max(10px, env(safe-area-inset-bottom, 10px)) !important;
    }

    #modal-root { overflow-y: auto !important; -webkit-overflow-scrolling: touch !important; }
    #modal-card { max-height: 86dvh !important; overflow-y: auto !important; -webkit-overflow-scrolling: touch !important; }
  `;
  document.head.appendChild(style);
}

function getLocalPrefs() {
  try { return JSON.parse(localStorage.getItem(`putxz-prefs-${me?.id || 'guest'}`) || '{}'); } catch { return {}; }
}
function saveLocalPrefs(patch) {
  const next = { ...getLocalPrefs(), ...patch };
  localStorage.setItem(`putxz-prefs-${me?.id || 'guest'}`, JSON.stringify(next));
  return next;
}
function getChatMetaMap(key) { return getLocalPrefs()[key] || {}; }
function setChatMetaFlag(key, friendId, value) {
  const map = { ...getChatMetaMap(key) };
  if (value) map[friendId] = value; else delete map[friendId];
  saveLocalPrefs({ [key]: map });
}

function getRecentStickerIds() {
  try { const arr = JSON.parse(localStorage.getItem(`putxz-recent-stickers-${me?.id || 'guest'}`) || '[]'); return Array.isArray(arr) ? arr : []; } catch { return []; }
}
function pushRecentStickerId(stickerId) {
  if (!stickerId) return;
  const next = [stickerId, ...getRecentStickerIds().filter(id => id !== stickerId)].slice(0, 14);
  localStorage.setItem(`putxz-recent-stickers-${me?.id || 'guest'}`, JSON.stringify(next));
}
function getSeenStatusIds() {
  try { const arr = JSON.parse(localStorage.getItem(`putxz-seen-statuses-${me?.id || 'guest'}`) || '[]'); return new Set(Array.isArray(arr) ? arr : []); } catch { return new Set(); }
}
function markStatusIdSeen(statusId) {
  if (!statusId) return;
  const set = getSeenStatusIds(); set.add(statusId);
  localStorage.setItem(`putxz-seen-statuses-${me?.id || 'guest'}`, JSON.stringify([...set].slice(-300)));
}

/* ============================================================================
   PRIVASI & SUARA NOTIFIKASI
   ============================================================================ */
function canSharePresenceWith(targetUserId, type = 'online') {
  const prefs = getLocalPrefs();
  const modeKey = type === 'online' ? 'onlinePrivacyMode' : 'lastSeenPrivacyMode';
  const excKey = type === 'online' ? 'onlineExcluded' : 'lastSeenExcluded';
  const incKey = type === 'online' ? 'onlineIncluded' : 'lastSeenIncluded';
  const defaultMode = (type === 'online' ? profile?.show_online : profile?.show_last_seen) === false ? 'nobody' : 'all';
  const mode = prefs[modeKey] || defaultMode;
  if (mode === 'nobody') return false;
  if (mode === 'except') return !(prefs[excKey] || []).includes(targetUserId);
  if (mode === 'only') return (prefs[incKey] || []).includes(targetUserId);
  return true;
}

function formatFriendPresenceText(friend) {
  if (!friend) return '';
  if (blockedIds.has(friend.id)) return 'Diblokir';
  const allowOnline = canSharePresenceWith(friend.id, 'online');
  const allowLastSeen = canSharePresenceWith(friend.id, 'lastSeen');
  if (friend.is_online && allowOnline) return 'Online';
  if (!allowLastSeen) return '';
  return lastSeenLabel(friend.last_seen_at);
}

function getSoundLibrary(type) {
  const normalized = type === 'videocall' ? 'call' : type;
  const list = getLocalPrefs()[`soundLibrary_${normalized}`];
  return Array.isArray(list) ? list : [];
}
function getSelectedSoundId(type) {
  const normalized = type === 'videocall' ? 'call' : type;
  return getLocalPrefs()[`selectedSoundId_${normalized}`] || 'default';
}
function getActiveCustomSound(type) {
  const normalized = type === 'videocall' ? 'call' : type;
  const selectedId = getSelectedSoundId(normalized);
  if (selectedId === 'default') return null;
  return getSoundLibrary(normalized).find(item => item.id === selectedId) || null;
}

/* ============================================================================
   NATIVE CAPACITOR NOTIFICATIONS + INLINE REPLY + SYSTEM SOUND CHANNEL
   ============================================================================ */
function getCapacitorLocalNotifications() {
  return window.Capacitor?.Plugins?.LocalNotifications || null;
}
function getCapacitorAppPlugin() {
  return window.Capacitor?.Plugins?.App || null;
}

async function initNativeNotificationChannels() {
  const LocalNotif = getCapacitorLocalNotifications();
  if (!LocalNotif) return false;
  try {
    await LocalNotif.requestPermissions();

    // Daftarkan ActionType untuk balas langsung dari notifikasi Android
    if (typeof LocalNotif.registerActionTypes === 'function') {
      await LocalNotif.registerActionTypes({
        types: [
          {
            id: 'PUTXZ_CHAT_REPLY',
            actions: [
              { id: 'reply', title: 'Balas', input: true, inputPlaceholder: 'Ketik balasan...' },
              { id: 'mark_read', title: 'Tandai dibaca' }
            ]
          },
          {
            id: 'PUTXZ_CALL_ACTIONS',
            actions: [
              { id: 'accept_call', title: 'Angkat' },
              { id: 'decline_call', title: 'Tolak', destructive: true }
            ]
          }
        ]
      });
    }

    await LocalNotif.createChannel({
      id: 'putxz_chat_notif',
      name: 'Notifikasi Chat',
      description: 'Nada pesan masuk Putxz Massager (bisa diganti di Setelan Android)',
      importance: 5,
      visibility: 1,
      vibration: true
    });
    await LocalNotif.createChannel({
      id: 'putxz_call_notif',
      name: 'Panggilan Masuk',
      description: 'Nada panggilan suara & video Putxz Massager',
      importance: 5,
      visibility: 1,
      vibration: true
    });
    await LocalNotif.createChannel({
      id: 'putxz_silent_notif',
      name: 'Notifikasi Senyap',
      description: 'Notifikasi tanpa suara',
      importance: 2,
      visibility: 1,
      vibration: false
    });
    nativeChannelsReady = true;
    return true;
  } catch (err) {
    console.debug('Capacitor LocalNotifications init:', err);
    return false;
  }
}

async function sendNativeAndroidNotification({ title, body, channelId, actionTypeId = undefined, extra = {} }) {
  const LocalNotif = getCapacitorLocalNotifications();
  if (!LocalNotif) return false;
  try {
    if (!nativeChannelsReady) await initNativeNotificationChannels();
    const notifId = Math.floor((Date.now() % 2000000000) + Math.random() * 999);
    await LocalNotif.schedule({
      notifications: [
        {
          id: notifId,
          title,
          body,
          channelId,
          actionTypeId,
          schedule: { at: new Date(Date.now() + 50) },
          extra
        }
      ]
    });
    return true;
  } catch (err) {
    console.debug('Capacitor schedule error:', err);
    return false;
  }
}

async function triggerPreviewSystemNotification(type = 'chat', soundLabel = 'Default Sistem HP') {
  const isCall = type === 'call' || type === 'videocall';
  const title = isCall ? 'Preview Suara Panggilan' : 'Preview Suara Chat';
  const body = `Channel: ${soundLabel} (Stream Notifikasi Sistem HP)`;
  const channelId = isCall ? 'putxz_call_notif' : 'putxz_chat_notif';

  await requestNotificationPermissionIfNeeded();
  const sentNative = await sendNativeAndroidNotification({ title, body, channelId });
  if (sentNative) return;

  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, {
        body,
        tag: `putxz-preview-${type}`,
        renotify: true,
        silent: false,
        vibrate: [150, 70, 150]
      });
    } catch {}
  }
}

async function requestNotificationPermissionIfNeeded() {
  await initNativeNotificationChannels();
  if ('Notification' in window && Notification.permission === 'default') {
    try { await Notification.requestPermission(); } catch {}
  }
}

async function showSystemChatNotification(sender, message) {
  const mutedChats = getChatMetaMap('mutedChats');
  if (mutedChats[sender.id]) return;

  const prefs = getLocalPrefs();
  const muteAll = Boolean(prefs.muteAllChatSounds);
  const preview = formatPreview(message);
  const { data: { session: currentSess } } = await supabase.auth.getSession();

  // Simpan kredensial aktif ke SharedPreferences Capacitor agar ReplyReceiver native bisa balas saat APK ditutup
  try {
    const PrefsPlugin = window.Capacitor?.Plugins?.Preferences;
    if (PrefsPlugin) {
      await PrefsPlugin.set({ key: 'supabase_url', value: publicSupabaseConfig.url });
      await PrefsPlugin.set({ key: 'supabase_key', value: publicSupabaseConfig.key });
      await PrefsPlugin.set({ key: 'access_token', value: currentSess?.access_token || '' });
      await PrefsPlugin.set({ key: 'my_user_id', value: me.id });
    }
  } catch {}

  const sentNative = await sendNativeAndroidNotification({
    title: sender.display_name,
    body: preview,
    channelId: muteAll ? 'putxz_silent_notif' : 'putxz_chat_notif',
    actionTypeId: 'PUTXZ_CHAT_REPLY',
    extra: {
      kind: 'chat',
      senderId: sender.id,
      conversationId: message.conversation_id,
      supabaseUrl: publicSupabaseConfig.url,
      publishableKey: publicSupabaseConfig.key,
      accessToken: currentSess?.access_token || '',
      myUserId: me.id
    }
  });
  if (sentNative) return;

  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(sender.display_name, {
        body: preview,
        tag: `putxz-chat-${sender.id}`,
        renotify: true,
        silent: muteAll,
        data: {
          kind: 'chat',
          senderId: sender.id,
          conversationId: message.conversation_id,
          userId: me.id,
          supabaseUrl: publicSupabaseConfig.url,
          publishableKey: publicSupabaseConfig.key,
          accessToken: currentSess?.access_token || ''
        },
        actions: [
          { action: 'reply', type: 'text', title: 'Balas', placeholder: `Balas ${sender.display_name}...` },
          { action: 'mark_read', title: 'Tandai dibaca' }
        ]
      });
    } catch {}
  }
}

async function showSystemCallNotification(caller, call) {
  const prefs = getLocalPrefs();
  const muteAll = Boolean(prefs.muteAllCallSounds);
  const isVideo = call.kind === 'video';
  const bodyText = isVideo ? 'Panggilan video masuk · Putxz Massager' : 'Panggilan suara masuk · Putxz Massager';

  const sentNative = await sendNativeAndroidNotification({
    title: caller.display_name,
    body: bodyText,
    channelId: muteAll ? 'putxz_silent_notif' : 'putxz_call_notif',
    actionTypeId: 'PUTXZ_CALL_ACTIONS',
    extra: { kind: 'call', callId: call.id, callerId: caller.id }
  });
  if (sentNative) return;

  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(caller.display_name, {
        body: bodyText,
        tag: `putxz-call-${call.id}`,
        requireInteraction: true,
        renotify: true,
        silent: muteAll,
        actions: [
          { action: 'accept_call', title: 'Angkat' },
          { action: 'decline_call', title: 'Tolak' }
        ]
      });
    } catch {}
  }
}

/* ============================================================================
   PERBAIKAN TOMBOL BACK HP (ANDROID HARDWARE BACK + BROWSER POPSTATE)
   ============================================================================ */
function handleHardwareOrBrowserBack() {
  if (!$('media-lightbox').classList.contains('hidden')) {
    closeLightbox();
    return true;
  }
  if (!$('status-viewer-overlay').classList.contains('hidden')) {
    closeWaStatusViewer();
    return true;
  }
  if ($('sticker-drawer') && !$('sticker-drawer').classList.contains('hidden')) {
    closeStickerDrawer();
    return true;
  }
  if (!$('modal-root').classList.contains('hidden')) {
    closeModal();
    return true;
  }
  if (musicDashboardOpen) {
    closeMusicDashboard();
    return true;
  }
  if (callSelectMode) {
    exitCallSelectMode();
    return true;
  }
  if (!$('chat-screen').classList.contains('hidden') && currentChat) {
    leaveChatScreen();
    return true;
  }
  if (activeView !== 'chats') {
    setView('chats');
    return true;
  }
  return false;
}

function setupBackNavigationGuard() {
  history.replaceState({ screen: 'home' }, '');
  window.addEventListener('popstate', () => {
    const handled = handleHardwareOrBrowserBack();
    if (handled) {
      history.pushState({ screen: 'guard' }, '');
    }
  });

  // Tangkap tombol Back fisik Android di Capacitor APK agar tidak langsung keluar APK
  const CapApp = getCapacitorAppPlugin();
  if (CapApp && typeof CapApp.addListener === 'function') {
    try {
      CapApp.addListener('backButton', ({ canGoBack }) => {
        const handled = handleHardwareOrBrowserBack();
        if (!handled) {
          if (canGoBack) window.history.back();
          else CapApp.exitApp?.();
        }
      });
    } catch (err) {
      console.debug('CapApp backButton:', err);
    }
  }
}

/* ============================================================================
   DASHBOARD LAGU TERPISAH (GAYA AURALYS + API METROLIST)
   ============================================================================ */
function ensureMusicCenterButton() {
  const nav = document.querySelector('#app-shell .bottom-nav');
  if (!nav || $('nav-music-center')) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'nav-music-center';
  btn.className = 'nav-item';
  btn.innerHTML = `${SVG_MUSIC}<span>Lagu</span>`;
  btn.addEventListener('click', openMusicDashboard);

  // Masukkan persis di tengah antara Status (index 1) dan Riwayat Call (index 2)
  const items = nav.querySelectorAll('.nav-item');
  if (items.length >= 3) {
    nav.insertBefore(btn, items[2]);
  } else {
    nav.appendChild(btn);
  }
}

function ensureMusicDashboardDom() {
  if ($('music-dashboard')) return;
  const wrap = document.createElement('section');
  wrap.id = 'music-dashboard';
  wrap.className = 'hidden';
  wrap.innerHTML = `
    <header class="music-topbar">
      <div class="music-topbar-left">
        <button type="button" id="music-back-to-chat" class="music-back-chat-btn">‹ Chat</button>
        <h2 class="music-brand-title" id="music-header-title">Beranda</h2>
      </div>
      <div class="music-topbar-actions">
        <button type="button" id="music-search-toggle" class="music-icon-pill" title="Cari lagu">🔍</button>
        <button type="button" id="music-refresh-btn" class="music-icon-pill" title="Muat ulang">↻</button>
      </div>
    </header>

    <div class="music-mood-strip" id="music-mood-strip">
      ${['Bersantai', 'Senang', 'Pesta', 'Perjalanan', 'Galau Indonesia', 'Lo-Fi'].map(mood => `
        <button type="button" class="music-mood-chip ${mood === musicMoodFilter ? 'active' : ''}" data-music-mood="${mood}">${mood}</button>
      `).join('')}
    </div>

    <div class="music-scroll-body" id="music-scroll-body">
      <form id="music-search-form" class="music-search-box">
        <input id="music-search-input" type="search" placeholder="Cari lagu, artis, atau album (API Metrolist)...">
        <button type="submit">Cari</button>
      </form>

      <div id="music-content-area">
        <p style="color:#a79eab;text-align:center;padding:30px 0">Memuat katalog lagu dari Metrolist...</p>
      </div>
    </div>

    <div class="music-floating-dock">
      <div id="music-mini-player" class="music-mini-player hidden">
        <img id="music-mini-cover" src="" alt="Cover">
        <div class="music-mini-info">
          <strong id="music-mini-title">Belum memutar lagu</strong>
          <small id="music-mini-artist">Putxz Music · Metrolist API</small>
        </div>
        <div class="music-mini-controls">
          <button type="button" id="music-prev-btn" class="music-ctrl-btn" title="Sebelumnya">⏮</button>
          <button type="button" id="music-playpause-btn" class="music-ctrl-btn primary" title="Putar / Jeda">▶</button>
          <button type="button" id="music-next-btn" class="music-ctrl-btn" title="Berikutnya">⏭</button>
        </div>
      </div>

      <nav class="music-glass-nav">
        <button type="button" class="music-nav-tab active" data-music-tab="home">🏠<span>Beranda</span></button>
        <button type="button" class="music-nav-tab" data-music-tab="explore">🧭<span>Jelajahi</span></button>
        <button type="button" class="music-nav-tab" data-music-tab="library">🎵<span>Koleksi</span></button>
      </nav>
    </div>
  `;
  document.body.appendChild(wrap);

  musicAudioEl = document.createElement('audio');
  musicAudioEl.preload = 'auto';
  musicAudioEl.crossOrigin = 'anonymous';
  document.body.appendChild(musicAudioEl);

  musicAudioEl.addEventListener('play', () => {
    musicIsPlaying = true;
    $('music-playpause-btn').textContent = '⏸';
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
  });
  musicAudioEl.addEventListener('pause', () => {
    musicIsPlaying = false;
    $('music-playpause-btn').textContent = '▶';
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  });
  musicAudioEl.addEventListener('ended', () => playNextMusicTrack());

  $('music-back-to-chat').addEventListener('click', closeMusicDashboard);
  $('music-search-toggle').addEventListener('click', () => $('music-search-input').focus());
  $('music-refresh-btn').addEventListener('click', () => fetchMetrolistTracks(musicMoodFilter));

  $('music-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('music-search-input').value.trim();
    if (q) fetchMetrolistTracks(q, true);
  });

  $('music-mood-strip').querySelectorAll('[data-music-mood]').forEach(chip => {
    chip.addEventListener('click', () => {
      musicMoodFilter = chip.dataset.musicMood;
      $('music-mood-strip').querySelectorAll('[data-music-mood]').forEach(c => c.classList.toggle('active', c === chip));
      fetchMetrolistTracks(musicMoodFilter, false);
    });
  });

  wrap.querySelectorAll('[data-music-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      musicSubTab = tab.dataset.musicTab;
      wrap.querySelectorAll('[data-music-tab]').forEach(t => t.classList.toggle('active', t === tab));
      $('music-header-title').textContent = musicSubTab === 'home' ? 'Beranda' : musicSubTab === 'explore' ? 'Jelajahi' : 'Koleksi';
      renderMusicDashboardContent();
    });
  });

  $('music-playpause-btn').addEventListener('click', () => {
    if (!musicAudioEl.src) return;
    if (musicAudioEl.paused) musicAudioEl.play().catch(() => {});
    else musicAudioEl.pause();
  });
  $('music-prev-btn').addEventListener('click', playPrevMusicTrack);
  $('music-next-btn').addEventListener('click', playNextMusicTrack);

  // Hentikan lagu hanya saat APK benar-benar ditutup/dihancurkan (bukan saat keluar ke Home screen)
  window.addEventListener('unload', () => {
    try { musicAudioEl.pause(); musicAudioEl.src = ''; } catch {}
  });
}

async function openMusicDashboard() {
  ensureMusicDashboardDom();
  musicDashboardOpen = true;
  $('app-shell').classList.add('hidden');
  $('music-dashboard').classList.remove('hidden');
  history.pushState({ screen: 'music' }, '');
  if (!musicTracks.length) {
    await fetchMetrolistTracks(musicMoodFilter, false);
  } else {
    renderMusicDashboardContent();
  }
}

function closeMusicDashboard() {
  musicDashboardOpen = false;
  $('music-dashboard')?.classList.add('hidden');
  $('app-shell').classList.remove('hidden');
}

function getSavedFavoriteTracks() {
  try { return JSON.parse(localStorage.getItem(`putxz-fav-music-${me?.id || 'guest'}`) || '[]'); } catch { return []; }
}
function toggleFavoriteTrack(track) {
  const list = getSavedFavoriteTracks();
  const exists = list.some(t => t.id === track.id);
  const next = exists ? list.filter(t => t.id !== track.id) : [track, ...list];
  localStorage.setItem(`putxz-fav-music-${me?.id || 'guest'}`, JSON.stringify(next.slice(0, 100)));
  toast(exists ? 'Dihapus dari Koleksi.' : 'Disimpan ke Koleksi.', 'success');
  renderMusicDashboardContent();
}

async function fetchMetrolistTracks(query, isSearch = false) {
  const area = $('music-content-area');
  if (area) area.innerHTML = '<p style="color:#a79eab;text-align:center;padding:28px 0">Mengambil daftar lagu dari API Metrolist…</p>';
  try {
    const action = isSearch ? 'search' : 'home';
    const res = await fetch(`/api/metrolist?action=${action}&q=${encodeURIComponent(query)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal memuat lagu');
    musicTracks = data.tracks || [];
    musicQueue = [...musicTracks];
    renderMusicDashboardContent();
  } catch (err) {
    if (area) area.innerHTML = `<p style="color:#f87171;text-align:center;padding:24px 0">${escapeHtml(err.message)}</p>`;
  }
}

function renderMusicDashboardContent() {
  const area = $('music-content-area');
  if (!area) return;

  if (musicSubTab === 'library') {
    const favs = getSavedFavoriteTracks();
    area.innerHTML = `
      <div class="music-sec-title"><span>Koleksi Favorit (${favs.length})</span></div>
      <div class="music-community-card">
        ${favs.length ? favs.map(t => `
          <div class="music-track-row ${musicCurrentTrack?.id === t.id ? 'playing' : ''}" data-play-track="${escapeHtml(t.id)}">
            <img src="${escapeHtml(t.cover)}" alt="">
            <div class="music-track-meta">
              <strong>${escapeHtml(t.title)}</strong>
              <small>${escapeHtml(t.artist)}</small>
            </div>
            <button type="button" class="music-ctrl-btn" data-fav-track="${escapeHtml(t.id)}">❤️</button>
          </div>
        `).join('') : '<p style="color:#a79eab;text-align:center;padding:16px 0">Belum ada lagu di Koleksi. Tekan ikon hati pada lagu untuk menyimpan.</p>'}
      </div>
    `;
    bindMusicListClicks(favs);
    return;
  }

  const quickItems = musicTracks.slice(0, 8);
  const communityItems = musicTracks.slice(8, 20);
  const favSet = new Set(getSavedFavoriteTracks().map(t => t.id));

  area.innerHTML = `
    <div class="music-sec-title"><span>Panggilan cepat</span></div>
    <div class="music-quick-grid">
      ${quickItems.map(t => `
        <button type="button" class="music-quick-card" data-play-track="${escapeHtml(t.id)}">
          <div class="music-quick-cover">
            <img src="${escapeHtml(t.cover)}" alt="${escapeHtml(t.title)}" loading="lazy">
          </div>
          <strong>${musicCurrentTrack?.id === t.id ? '▶ ' : ''}${escapeHtml(t.title)}</strong>
          <small>${escapeHtml(t.artist)}</small>
        </button>
      `).join('')}
      <button type="button" class="music-quick-card" id="music-shuffle-all">
        <div class="music-shuffle-tile">
          <span></span><span></span><span></span>
          <span></span><span></span><span></span>
          <span></span><span></span><span></span>
        </div>
        <strong>Putar Acak</strong>
        <small>Semua lagu</small>
      </button>
    </div>

    <div class="music-sec-title"><span>Dari komunitas</span></div>
    <div class="music-community-card">
      ${(communityItems.length ? communityItems : musicTracks).map(t => `
        <div class="music-track-row ${musicCurrentTrack?.id === t.id ? 'playing' : ''}" data-play-track="${escapeHtml(t.id)}">
          <img src="${escapeHtml(t.cover)}" alt="" loading="lazy">
          <div class="music-track-meta">
            <strong>${escapeHtml(t.title)}</strong>
            <small>${escapeHtml(t.artist)}</small>
          </div>
          <button type="button" class="music-ctrl-btn" data-fav-track="${escapeHtml(t.id)}">${favSet.has(t.id) ? '❤️' : '🤍'}</button>
        </div>
      `).join('')}
    </div>
  `;

  $('music-shuffle-all')?.addEventListener('click', () => {
    if (!musicTracks.length) return;
    const rand = musicTracks[Math.floor(Math.random() * musicTracks.length)];
    playMetrolistTrack(rand);
  });

  bindMusicListClicks(musicTracks);
}

function bindMusicListClicks(sourceList) {
  const area = $('music-content-area');
  if (!area) return;
  area.querySelectorAll('[data-play-track]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-fav-track]')) return;
      const track = sourceList.find(t => t.id === el.dataset.playTrack) || musicTracks.find(t => t.id === el.dataset.playTrack);
      if (track) playMetrolistTrack(track);
    });
  });
  area.querySelectorAll('[data-fav-track]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const track = sourceList.find(t => t.id === btn.dataset.favTrack) || musicTracks.find(t => t.id === btn.dataset.favTrack);
      if (track) toggleFavoriteTrack(track);
    });
  });
}

async function playMetrolistTrack(track) {
  if (!track) return;
  musicCurrentTrack = track;
  $('music-mini-player').classList.remove('hidden');
  $('music-mini-cover').src = track.cover || '';
  $('music-mini-title').textContent = track.title;
  $('music-mini-artist').textContent = `Memuat audio · ${track.artist}`;
  renderMusicDashboardContent();

  try {
    const res = await fetch(`/api/metrolist?action=stream&videoId=${encodeURIComponent(track.id)}`);
    const data = await res.json();
    if (!res.ok || !data.url) throw new Error(data.error || 'Stream audio tidak ditemukan.');

    musicAudioEl.src = data.url;
    await musicAudioEl.play();
    $('music-mini-artist').textContent = track.artist;

    // Integrasi MediaSession API agar tetap berputar saat keluar ke Home screen & muncul kontrol di lockscreen
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: 'Putxz Music · Metrolist',
        artwork: track.cover ? [{ src: track.cover, sizes: '512x512', type: 'image/jpeg' }] : []
      });
      navigator.mediaSession.setActionHandler('play', () => musicAudioEl.play());
      navigator.mediaSession.setActionHandler('pause', () => musicAudioEl.pause());
      navigator.mediaSession.setActionHandler('previoustrack', playPrevMusicTrack);
      navigator.mediaSession.setActionHandler('nexttrack', playNextMusicTrack);
    }
  } catch (err) {
    $('music-mini-artist').textContent = `Gagal: ${err.message}`;
    toast(err.message, 'error');
  }
}

function playNextMusicTrack() {
  if (!musicQueue.length || !musicCurrentTrack) return;
  const idx = musicQueue.findIndex(t => t.id === musicCurrentTrack.id);
  const next = musicQueue[(idx + 1) % musicQueue.length];
  playMetrolistTrack(next);
}
function playPrevMusicTrack() {
  if (!musicQueue.length || !musicCurrentTrack) return;
  const idx = musicQueue.findIndex(t => t.id === musicCurrentTrack.id);
  const prev = musicQueue[(idx - 1 + musicQueue.length) % musicQueue.length];
  playMetrolistTrack(prev);
}

/* ============================================================================
   SISA APLIKASI CHAT, CALL, STATUS, STIKER, PENGATURAN
   ============================================================================ */
function setupViewportSync() {
  let prevKb = 0;
  const sync = () => {
    const vv = window.visualViewport;
    let kb = 0;
    if (vv) {
      kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      document.documentElement.style.setProperty('--kb', `${kb}px`);
      document.documentElement.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
      document.documentElement.style.setProperty('--vvt', `${Math.round(vv.offsetTop)}px`);
    } else {
      document.documentElement.style.setProperty('--kb', '0px');
      document.documentElement.style.setProperty('--vvh', `${window.innerHeight}px`);
      document.documentElement.style.setProperty('--vvt', '0px');
    }
    if (kb > prevKb && currentChat && !$('chat-screen').classList.contains('hidden')) {
      const list = $('chat-message-list');
      if (list && (list.scrollHeight - list.scrollTop - list.clientHeight) < 160) {
        requestAnimationFrame(() => scrollMessagesToBottom(false));
      }
    }
    prevKb = kb;
  };
  sync();
  window.visualViewport?.addEventListener('resize', sync);
  window.visualViewport?.addEventListener('scroll', sync);
  window.addEventListener('resize', sync);
}

function toast(message, type = '') {
  const node = document.createElement('div');
  node.className = `toast ${type}`;
  node.textContent = message;
  $('toast-root').appendChild(node);
  setTimeout(() => node.remove(), 3300);
}
function setBusy(button, busy, label = 'Memproses…') {
  if (!button) return;
  if (busy) { button.dataset.oldText = button.innerHTML; button.disabled = true; button.innerHTML = `<span class="spinner"></span>${label}`; }
  else { button.disabled = false; if (button.dataset.oldText) button.innerHTML = button.dataset.oldText; }
}
function avatarMarkup(person, className = 'avatar') {
  const name = person?.display_name || person?.username || 'User';
  const path = person?.avatar_path;
  let url = null;
  if (path && supabase) url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  return `<span class="${className}">${url ? `<img src="${escapeHtml(url)}" alt="Foto ${escapeHtml(name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none';this.parentElement.textContent='${escapeHtml(initials(name))}'">` : escapeHtml(initials(name))}</span>`;
}
function openModal(title, content, options = {}) {
  $('modal-card').innerHTML = `<div class="modal-head"><h3>${escapeHtml(title)}</h3><button class="modal-close" type="button" data-close-modal aria-label="Tutup">×</button></div>${content}`;
  $('modal-root').classList.remove('hidden');
  $('modal-card').scrollTop = 0;
  history.pushState({ screen: 'modal' }, '');
  const focusable = $('modal-card').querySelector('input,textarea,button,select');
  if (options.focus !== false) setTimeout(() => focusable?.focus(), 60);
}
function closeModal() { $('modal-root').classList.add('hidden'); $('modal-card').innerHTML = ''; }

function setTheme(theme, mode) {
  const validTheme = THEMES.some(t => t[0] === theme) ? theme : 'liquid-glass';
  const validMode = mode === 'dark' ? 'dark' : 'light';
  document.body.dataset.theme = validTheme;
  document.body.dataset.mode = validMode;
  document.body.className = `theme-${validTheme}`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', validMode === 'dark' ? '#121018' : '#f8f7fc');
  localStorage.setItem('putxz-theme', validTheme);
  localStorage.setItem('putxz-mode', validMode);
}
function showScreen(name) {
  $('login-screen').classList.toggle('hidden', name !== 'login');
  $('app-shell').classList.toggle('hidden', name !== 'app');
  $('chat-screen').classList.toggle('hidden', name !== 'chat');
}
function setView(view) {
  activeView = view;
  document.querySelectorAll('.nav-item').forEach(btn => btn.classList.toggle('active', btn.dataset.view === view));
  document.querySelectorAll('.view').forEach(section => {
    section.classList.toggle('active-view', section.id === `view-${view}`);
  });
  window.scrollTo(0, 0);
  const titles = { chats:'Your Chats', status:'Status', calls:'Riwayat Call', settings:'Pengaturan' };
  $('top-title').textContent = titles[view] || 'Your Chats';
  if (view === 'status') loadStatuses();
  if (view === 'calls') loadCallHistory();
  if (view === 'settings') renderSettings();
  showScreen('app');
}
function formatPreview(message) {
  if (!message) return 'Mulai percakapan';
  if (message.deleted_at) return 'Pesan dihapus';
  const kindText = { image:'Foto', video:'Video', audio:'Voice note', file:'Berkas', sticker:'Stiker' };
  const parsedStatus = parseStatusReply(message.body);
  if (parsedStatus) return `Balasan status: ${parsedStatus.text}`;
  return message.body || message.caption || kindText[message.kind] || 'Pesan';
}

function detectMediaKindAndMime(file) {
  const rawType = (file?.type || '').split(';')[0].trim().toLowerCase();
  const name = (file?.name || '').toLowerCase();
  if (rawType.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|avif|heic|heif|bmp)$/.test(name)) {
    return { kind: 'image', contentType: rawType || 'image/jpeg' };
  }
  if (rawType.startsWith('video/') || /\.(mp4|mov|m4v|webm|3gp|3gpp|mkv|avi|mpeg|mpg|ts|flv)$/.test(name)) {
    return { kind: 'video', contentType: rawType || 'video/mp4' };
  }
  if (rawType.startsWith('audio/') || /\.(mp3|m4a|ogg|opus|wav|aac|webm|flac)$/.test(name)) {
    return { kind: 'audio', contentType: rawType || 'audio/mpeg' };
  }
  return { kind: 'file', contentType: rawType || 'application/octet-stream' };
}

async function loadConfig() {
  const response = await fetch('/api/config', { cache: 'no-store' });
  const config = await response.json().catch(() => ({}));
  if (!response.ok || !config.supabaseUrl || !config.publishableKey) throw new Error(config.error || 'Konfigurasi Supabase belum ada di Vercel.');
  publicSupabaseConfig = { url: config.supabaseUrl, key: config.publishableKey };
  supabase = createClient(config.supabaseUrl, config.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
}
async function loadMyProfile() {
  const { data, error } = await supabase.from('profiles').select('id,username,display_name,bio,avatar_path,is_owner,show_online,show_last_seen,show_status_to_friends,last_seen_at').eq('id', me.id).single();
  if (error) throw error;
  profile = data;
  $('greeting').textContent = `Welcome back, ${profile.display_name}`;
  $('my-avatar').innerHTML = avatarMarkup(profile).replace(/^<span class="avatar">|<\/span>$/g, '');
  $('my-avatar').className = 'avatar';
}
async function loadBlockedUsers() {
  try {
    const { data } = await supabase.from('blocked_users').select('blocked_id').eq('blocker_id', me.id);
    blockedIds = new Set((data || []).map(r => r.blocked_id));
  } catch { blockedIds = new Set(); }
}
async function login(username, password) {
  const clean = username.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(clean)) throw new Error('Username harus 3–24 karakter, huruf kecil, angka, atau underscore.');
  const { data, error } = await supabase.auth.signInWithPassword({ email: usernameEmail(clean), password });
  if (error) throw new Error('Username atau password salah.');
  session = data.session; me = data.user;
  await loadMyProfile();
  await startApplication();
}
async function startApplication() {
  setTheme(localStorage.getItem('putxz-theme') || 'liquid-glass', localStorage.getItem('putxz-mode') || 'light');
  ensureMusicCenterButton();
  showScreen('app');
  $('greeting').textContent = `Welcome back, ${profile.display_name}`;
  await refreshFriends();
  await loadBlockedUsers();
  await loadFriendRequests();
  await refreshStoriesStrip();
  await renderChatList();
  await loadStickers();
  startHeartbeat();
  subscribeFriendsAndCalls();
  requestNotificationPermissionIfNeeded();
  flushPendingMessages().catch(() => {});

  // Listener aman tanpa .catch() pada PluginListenerHandle
  const LocalNotif = getCapacitorLocalNotifications();
  if (LocalNotif && typeof LocalNotif.addListener === 'function') {
    try {
      LocalNotif.addListener('localNotificationActionPerformed', async (notificationAction) => {
        const actionId = notificationAction?.actionId;
        const inputValue = notificationAction?.inputValue;
        const extra = notificationAction?.notification?.extra || {};

        if (actionId === 'reply' && inputValue && extra.conversationId) {
          await supabase.from('messages').insert({
            conversation_id: extra.conversationId,
            sender_id: me.id,
            kind: 'text',
            body: String(inputValue).trim()
          });
          if (currentChat?.id === extra.senderId) renderMessages(true, false).catch(() => {});
          renderChatList().catch(() => {});
          return;
        }
        if (extra.senderId) {
          openChat(extra.senderId);
        }
      });
    } catch (err) {
      console.debug('LocalNotif listener:', err);
    }
  }
}

async function logout() {
  try { await writePresence(false); } catch {}
  stopHeartbeat();
  await closeActiveCall(true);
  await supabase.auth.signOut();
  session = null; me = null; profile = null; friends = [];
  if (friendChannel) await supabase.removeChannel(friendChannel);
  if (callInboxChannel) await supabase.removeChannel(callInboxChannel);
  if (globalMessageChannel) await supabase.removeChannel(globalMessageChannel);
  showScreen('login');
}

async function refreshFriends() {
  const { data, error } = await supabase.rpc('get_friend_list');
  if (error) throw error;
  friends = data || [];
  $('friend-count').textContent = `${friends.length} teman`;
}
async function loadFriendRequests() {
  const { data, error } = await supabase.rpc('get_friend_requests');
  if (error) throw error;
  friendRequestRows = data || [];
  $('requests-dot').classList.toggle('hidden', !friendRequestRows.length);
}
function subscribeFriendsAndCalls() {
  if (friendChannel) supabase.removeChannel(friendChannel);
  friendChannel = supabase.channel(`friends-${me.id}`)
    .on('postgres_changes', { event:'*', schema:'public', table:'friendships' }, async () => {
      try { await refreshFriends(); await loadFriendRequests(); await renderChatList(); await refreshStoriesStrip(); } catch {}
    })
    .subscribe();

  if (callInboxChannel) supabase.removeChannel(callInboxChannel);
  callInboxChannel = supabase.channel(`call-inbox-${me.id}`)
    .on('postgres_changes', { event:'INSERT', schema:'public', table:'calls', filter:`callee_id=eq.${me.id}` }, payload => {
      if (payload.new?.status === 'ringing' && !activeCall && !incomingCall && !blockedIds.has(payload.new.caller_id)) {
        showIncomingCall(payload.new);
      }
    })
    .on('postgres_changes', { event:'UPDATE', schema:'public', table:'calls', filter:`callee_id=eq.${me.id}` }, payload => {
      if (incomingCall?.call.id === payload.new.id && payload.new.status !== 'ringing') {
        $('incoming-call').classList.add('hidden');
        incomingCall = null;
      }
    })
    .on('postgres_changes', { event:'UPDATE', schema:'public', table:'calls', filter:`caller_id=eq.${me.id}` }, payload => {
      if (activeCall?.id === payload.new.id && ['rejected','ended','missed'].includes(payload.new.status)) closeActiveCall(true);
    })
    .subscribe();

  if (globalMessageChannel) supabase.removeChannel(globalMessageChannel);
  globalMessageChannel = supabase.channel(`global-msg-${me.id}`)
    .on('postgres_changes', { event:'INSERT', schema:'public', table:'messages' }, async payload => {
      const msg = payload.new;
      if (!msg || msg.sender_id === me.id) return;
      if (blockedIds.has(msg.sender_id)) return;
      const sender = friends.find(f => f.id === msg.sender_id);
      if (!sender) return;

      const isViewingThisChat = currentChat?.id === sender.id && !$('chat-screen').classList.contains('hidden') && document.visibilityState === 'visible';
      if (!isViewingThisChat) {
        await showSystemChatNotification(sender, msg);
      }
      if (activeView === 'chats') renderChatList().catch(() => {});
    })
    .subscribe();
}

async function writePresence(isActive) {
  if (!me || !supabase) return;
  const prefs = getLocalPrefs();
  const onlineMode = prefs.onlinePrivacyMode || (profile?.show_online === false ? 'nobody' : 'all');
  const lastSeenMode = prefs.lastSeenPrivacyMode || (profile?.show_last_seen === false ? 'nobody' : 'all');
  const now = new Date();
  const nowIso = now.toISOString();
  const allowActiveOnline = isActive && onlineMode !== 'nobody';
  const onlineUntil = allowActiveOnline ? new Date(now.getTime() + 65000).toISOString() : nowIso;
  const patch = { online_until: onlineUntil };
  if (lastSeenMode !== 'nobody') patch.last_seen_at = nowIso;
  await supabase.from('profiles').update(patch).eq('id', me.id);
}

function startHeartbeat() {
  stopHeartbeat();
  const beat = async () => writePresence(document.visibilityState !== 'hidden');
  beat();
  heartbeatTimer = setInterval(async () => {
    await beat();
    if (pendingMessages.length) flushPendingMessages().catch(() => {});
    try {
      await refreshFriends();
      if (currentChat) {
        const fresh = friends.find(f => f.id === currentChat.id);
        if (!fresh) {
          await leaveChatScreen();
          toast('Akses chat berakhir karena kalian tidak lagi berteman.', 'error');
        } else {
          currentChat = fresh;
          $('chat-presence').textContent = formatFriendPresenceText(fresh);
        }
      }
      if (activeView === 'chats') await renderChatList();
    } catch {}
  }, 25000);
  visibilityHandler = () => { writePresence(document.visibilityState !== 'hidden'); };
  pageHideHandler = () => { writePresence(false); };
  focusHandler = () => { beat(); flushPendingMessages().catch(() => {}); };
  document.addEventListener('visibilitychange', visibilityHandler);
  window.addEventListener('pagehide', pageHideHandler);
  window.addEventListener('focus', focusHandler);
}
function stopHeartbeat() {
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatTimer = null;
  if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler);
  if (pageHideHandler) window.removeEventListener('pagehide', pageHideHandler);
  if (focusHandler) window.removeEventListener('focus', focusHandler);
}

/* ============================================================================
   PENGATURAN SUARA & CHANNEL ANDROID
   ============================================================================ */
function openSoundPickerModal(type) {
  const normalized = type === 'videocall' ? 'call' : type;
  const labelTitle = normalized === 'chat' ? 'Suara Notifikasi Chat' : 'Suara Panggilan (Call & Video Call)';
  const channelLabel = normalized === 'chat' ? 'Notifikasi Chat' : 'Panggilan Masuk';

  openModal(labelTitle, `
    <div class="modal-form">
      <p class="modal-help">
        Di Android 8+, suara notifikasi dikunci oleh sistem pada channel <b>${channelLabel}</b> agar tetap berbunyi lewat volume <b>Notifikasi HP</b> (bukan Media).
      </p>
      <div class="owner-account-browser" style="max-height:280px">
        <button type="button" class="owner-account-item selected" id="modal-test-channel-btn">
          <span class="owner-account-left">
            <span class="sound-icon-chip">🔔</span>
            <span class="owner-account-meta">
              <strong>Uji Nada Channel "${channelLabel}"</strong>
              <small>Kirim notifikasi tes lewat stream Notifikasi Android</small>
            </span>
          </span>
          <span class="owner-account-badge">Tes ▶</span>
        </button>

        <button type="button" class="owner-account-item" id="modal-open-android-channel-btn">
          <span class="owner-account-left">
            <span class="sound-icon-chip">🎵</span>
            <span class="owner-account-meta">
              <strong>Pilih File MP3 dari HP (Setelan Android)</strong>
              <small>Buka Pengaturan Notifikasi Aplikasi → ${channelLabel} → Suara</small>
            </span>
          </span>
          <span class="owner-account-badge">Buka ↗</span>
        </button>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn secondary" data-close-modal>Tutup</button>
      </div>
    </div>
  `, { focus: false });

  $('modal-test-channel-btn').addEventListener('click', async () => {
    await triggerPreviewSystemNotification(normalized, channelLabel);
    toast(`Notifikasi tes dikirim ke channel ${channelLabel}.`, 'success');
  });

  $('modal-open-android-channel-btn').addEventListener('click', async () => {
    const CapApp = getCapacitorAppPlugin();
    if (CapApp && typeof CapApp.openUrl === 'function') {
      try {
        await CapApp.openUrl({ url: 'app-settings:' });
        return;
      } catch {}
    }
    toast(`Buka Setelan HP → Aplikasi → Putxz Massager → Notifikasi → ${channelLabel} → Suara.`, 'success');
  });
}

function renderSettings() {
  if (!profile) return;
  const currentTheme = document.body.dataset.theme || 'liquid-glass';
  const dark = document.body.dataset.mode === 'dark';
  const prefs = getLocalPrefs();

  $('settings-content').innerHTML = `
    <section class="settings-card">
      <h3>Profil saya</h3>
      <div class="profile-settings-head">${avatarMarkup(profile)}<div><strong>${escapeHtml(profile.display_name)}</strong><small>@${escapeHtml(profile.username)}</small></div></div>
      <label class="modal-form">Nama tampilan<input id="setting-display-name" class="field-input" maxlength="48" value="${escapeHtml(profile.display_name)}"></label>
      <label class="modal-form">Bio<textarea id="setting-bio" class="field-textarea" maxlength="160" placeholder="Tulis bio singkat...">${escapeHtml(profile.bio || '')}</textarea></label>
      <label class="modal-form">Ganti foto profil<input id="setting-avatar-file" class="field-input" type="file" accept="image/png,image/jpeg,image/webp,image/avif"></label>
      <div class="settings-actions">
        <button id="save-profile" class="btn primary small">Simpan profil</button>
        ${profile.avatar_path ? '<button id="delete-avatar-button" class="btn danger small">Hapus foto profil</button>' : ''}
        <button id="logout-button" class="btn secondary small">Keluar</button>
      </div>
    </section>

    <section class="settings-card">
      <h3>Suara & Notifikasi</h3>
      <p class="modal-help" style="margin-bottom:10px">Notifikasi memakai channel <b>Notifikasi Sistem HP</b> (bukan jalur Media) dan mendukung <b>Balas langsung dari notifikasi</b>.</p>
      <div class="settings-row">
        <div><strong>Tes notifikasi sistem HP</strong><small>Uji suara & tombol Balas cepat di panel notifikasi.</small></div>
        <button type="button" id="test-system-notif" class="btn primary small">Tes Notif</button>
      </div>
      <div class="settings-row">
        <div><strong>Bisukan notifikasi chat</strong><small>Kirim notifikasi senyap tanpa suara/getar.</small></div>
        <input id="mute-all-chat-sound" class="switch" type="checkbox" ${prefs.muteAllChatSounds ? 'checked' : ''}>
      </div>
      <div class="settings-row">
        <div><strong>Bisukan notifikasi panggilan masuk</strong><small>Senyapkan notifikasi voice call & video call masuk.</small></div>
        <input id="mute-all-call-sound" class="switch" type="checkbox" ${prefs.muteAllCallSounds ? 'checked' : ''}>
      </div>

      <div style="margin-top:14px;display:flex;flex-direction:column;gap:10px">
        <button type="button" id="open-sound-picker-chat" class="sound-picker-trigger">
          <span class="owner-account-left">
            <span class="sound-icon-chip">🔔</span>
            <span class="owner-account-meta">
              <strong>Suara Notifikasi Chat</strong>
              <small>Ketuk untuk uji atau pilih MP3 di Setelan Notifikasi HP</small>
            </span>
          </span>
          <span class="owner-account-badge">Atur ▾</span>
        </button>

        <button type="button" id="open-sound-picker-call" class="sound-picker-trigger">
          <span class="owner-account-left">
            <span class="sound-icon-chip">📞</span>
            <span class="owner-account-meta">
              <strong>Suara Panggilan (Call & Video Call)</strong>
              <small>Ketuk untuk uji atau pilih MP3 di Setelan Notifikasi HP</small>
            </span>
          </span>
          <span class="owner-account-badge">Atur ▾</span>
        </button>
      </div>
    </section>

    <section class="settings-card">
      <h3>Tampilan</h3>
      <div class="settings-row"><div><strong>Dark mode</strong><small>Ubah tampilan seluruh aplikasi.</small></div><input id="dark-mode-switch" class="switch" type="checkbox" ${dark ? 'checked' : ''}></div>
      <h3 style="margin-top:16px">Pilih gaya UI</h3>
      <div class="theme-grid">${THEMES.map(t => `<button class="theme-choice ${currentTheme === t[0] ? 'active' : ''}" data-theme-choice="${t[0]}"><strong>${t[1]}</strong><small>${t[2]}</small></button>`).join('')}</div>
    </section>
  `;

  $('dark-mode-switch').addEventListener('change', e => { setTheme(document.body.dataset.theme, e.target.checked ? 'dark' : 'light'); renderSettings(); });
  $('settings-content').querySelectorAll('[data-theme-choice]').forEach(btn => btn.addEventListener('click', () => { setTheme(btn.dataset.themeChoice, document.body.dataset.mode); renderSettings(); toast(`Tema ${btn.dataset.themeChoice} diterapkan.`, 'success'); }));
  $('save-profile').addEventListener('click', saveProfile);
  $('delete-avatar-button')?.addEventListener('click', deleteMyAvatar);
  $('logout-button').addEventListener('click', logout);

  $('test-system-notif').addEventListener('click', async () => {
    await sendNativeAndroidNotification({
      title: 'Putxz Massager · Tes Balas Cepat',
      body: 'Tarik notifikasi ke bawah lalu pencet "Balas"!',
      channelId: 'putxz_chat_notif',
      actionTypeId: 'PUTXZ_CHAT_REPLY',
      extra: { kind: 'chat', senderId: me.id, conversationId: currentConversationId || '' }
    });
    toast('Notifikasi tes dikirim.', 'success');
  });

  $('mute-all-chat-sound').addEventListener('change', e => saveLocalPrefs({ muteAllChatSounds: e.target.checked }));
  $('mute-all-call-sound').addEventListener('change', e => saveLocalPrefs({ muteAllCallSounds: e.target.checked }));
  $('open-sound-picker-chat')?.addEventListener('click', () => openSoundPickerModal('chat'));
  $('open-sound-picker-call')?.addEventListener('click', () => openSoundPickerModal('call'));
}

/* ============================================================================
   CHAT LIST, MESSAGES, CALLS, STATUS, STICKERS (CORE)
   ============================================================================ */
async function renderChatList() {
  const list = $('chat-list');
  if (!friends.length) {
    $('archived-banner').classList.add('hidden');
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><strong>Belum ada teman</strong> Cari username temanmu, lalu kirim permintaan pertemanan.<br><button class="btn primary small" id="empty-find-friend" style="margin-top:14px">Cari teman</button></div>`;
    $('empty-find-friend')?.addEventListener('click', openFindFriends);
    return;
  }
  const { data: conversations } = await supabase.from('conversations').select('id,user_one,user_two,updated_at').or(`user_one.eq.${me.id},user_two.eq.${me.id}`).order('updated_at', { ascending:false });
  const convs = conversations || [];
  const ids = convs.map(c => c.id);
  let lastMessages = [];
  if (ids.length) {
    const result = await supabase.from('messages').select('id,conversation_id,sender_id,kind,body,caption,created_at,deleted_at').in('conversation_id', ids).order('created_at', { ascending:false }).limit(500);
    lastMessages = result.data || [];
  }
  const lastByConversation = new Map();
  for (const msg of lastMessages) {
    if (!lastByConversation.has(msg.conversation_id)) lastByConversation.set(msg.conversation_id, msg);
  }
  const convByFriend = new Map();
  convs.forEach(c => convByFriend.set(c.user_one === me.id ? c.user_two : c.user_one, c));

  const ordered = [...friends].sort((a, b) => {
    const ca = convByFriend.get(a.id), cb = convByFriend.get(b.id);
    return new Date(cb?.updated_at || 0) - new Date(ca?.updated_at || 0) || a.display_name.localeCompare(b.display_name);
  });

  list.innerHTML = ordered.map((friend) => {
    const conversation = convByFriend.get(friend.id);
    const last = conversation ? lastByConversation.get(conversation.id) : null;
    const preview = blockedIds.has(friend.id) ? 'Pengguna diblokir' : (last ? formatPreview(last) : 'Mulai percakapan');
    const showGreenDot = friend.is_online && !blockedIds.has(friend.id);
    return `<button class="chat-row" data-friend-id="${friend.id}">
      ${avatarMarkup(friend)}${showGreenDot ? '<span class="online-dot"></span>' : ''}
      <span class="chat-info">
        <span class="chat-name-row">
          <strong>${escapeHtml(friend.display_name)}</strong>
          <small class="chat-time">${last ? timeLabel(last.created_at) : ''}</small>
        </span>
        <span class="chat-preview">${escapeHtml(preview)}</span>
      </span>
    </button>`;
  }).join('');

  list.querySelectorAll('[data-friend-id]').forEach(btn => {
    btn.addEventListener('click', () => openChat(btn.dataset.friendId));
  });
}

async function openChat(friendId) {
  const friend = friends.find(f => f.id === friendId);
  if (!friend) return toast('Kalian harus berteman dulu.', 'error');
  try {
    const { data: conversationId, error } = await supabase.rpc('get_or_create_conversation', { other_user: friendId });
    if (error) throw error;
    currentChat = friend;
    currentConversationId = conversationId;
    lastRenderedSignature = '';
    replyTarget = null;
    inChatSearchQuery = '';
    $('in-chat-search-bar').classList.add('hidden');
    $('in-chat-search-input').value = '';
    $('chat-avatar').innerHTML = avatarMarkup(friend).replace(/^<span class="avatar">|<\/span>$/g, '');
    $('chat-avatar').className = 'avatar';
    $('chat-name').textContent = friend.display_name;
    $('chat-presence').textContent = formatFriendPresenceText(friend);
    $('reply-bar').classList.add('hidden');
    $('message-input').value = '';
    await renderMessages(true, false);

    if (messageChannel) await supabase.removeChannel(messageChannel);
    messageChannel = supabase.channel(`messages-${conversationId}`)
      .on('postgres_changes', { event:'*', schema:'public', table:'messages', filter:`conversation_id=eq.${conversationId}` }, () => renderMessages(false, true))
      .subscribe();

    history.pushState({ screen: 'chat', friendId }, '');
    showScreen('chat');
    setTimeout(() => scrollMessagesToBottom(false), 60);
  } catch (error) { toast(error.message || 'Gagal membuka chat.', 'error'); }
}

async function leaveChatScreen() {
  if (messageChannel) await supabase.removeChannel(messageChannel); messageChannel = null;
  currentChat = null;
  currentConversationId = null;
  lastRenderedSignature = '';
  await refreshFriends();
  await renderChatList();
  showScreen('app');
  setView('chats');
}

function scrollMessagesToBottom(smooth = false) {
  const node = $('chat-message-list');
  if (!node) return;
  if (smooth) node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' });
  else node.scrollTop = node.scrollHeight;
}

async function getSignedMedia(path, bucket = 'chat-media') {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  return error ? null : data.signedUrl;
}

function renderMessages(scrollToBottom = true, preservePosition = false) {
  renderQueueChain = renderQueueChain.then(() => renderMessagesImpl(scrollToBottom, preservePosition)).catch(() => {});
  return renderQueueChain;
}

async function renderMessagesImpl(scrollToBottom = true, preservePosition = false) {
  if (!currentConversationId || !currentChat) return;
  const node = $('chat-message-list');
  const prevConvId = currentConversationId;
  const { data: serverRows } = await supabase
    .from('messages')
    .select('id,conversation_id,sender_id,kind,body,caption,media_path,reply_to,edited_at,read_at,deleted_at,created_at')
    .eq('conversation_id', prevConvId)
    .order('created_at', { ascending:true })
    .limit(300);

  if (currentConversationId !== prevConvId || !currentChat) return;
  const combinedRows = [...(serverRows || []), ...pendingMessages.filter(p => p.conversation_id === prevConvId)];
  currentMessages = combinedRows;

  node.innerHTML = `<div class="message-date-pill">Percakapan pribadi</div>` + currentMessages.map(msg => {
    const mine = msg.sender_id === me.id;
    if (msg.deleted_at) {
      return `<article class="message-row ${mine?'mine':''}" data-message-id="${msg.id}"><div class="message-bubble"><span class="message-body"><i>Pesan ini dihapus</i></span></div></article>`;
    }
    return `<article class="message-row ${mine?'mine':''}" data-message-id="${msg.id}">
      <div class="message-bubble">
        <div class="message-body">${escapeHtml(msg.body || msg.caption || '')}</div>
        <div class="message-meta"><span>${timeLabel(msg.created_at)}</span>${mine ? `<span>${msg.read_at ? '✓✓' : '✓'}</span>` : ''}</div>
      </div>
    </article>`;
  }).join('');

  if (scrollToBottom) node.scrollTop = node.scrollHeight;
}

async function flushPendingMessages() {
  if (pendingFlushRunning || !pendingMessages.length || !supabase) return;
  pendingFlushRunning = true;
  try {
    while (pendingMessages.length > 0) {
      const item = pendingMessages[0];
      const { error } = await supabase.from('messages').insert({
        conversation_id: item.conversation_id,
        sender_id: item.sender_id,
        kind: item.kind,
        body: item.body,
        caption: item.caption,
        media_path: item.media_path,
        reply_to: item.reply_to
      });
      if (error) break;
      pendingMessages.shift();
      if (currentConversationId === item.conversation_id) await renderMessages(false, true);
      renderChatList().catch(() => {});
    }
  } finally { pendingFlushRunning = false; }
}

async function sendMessage({ body = '', kind = 'text', caption = '', media_path = null, reply_to = null }) {
  if (!currentConversationId) throw new Error('Buka chat terlebih dahulu.');
  pendingMessages.push({
    id: `pending-${crypto.randomUUID()}`,
    _pending: true,
    conversation_id: currentConversationId,
    sender_id: me.id,
    kind, body, caption, media_path, reply_to,
    created_at: new Date().toISOString()
  });
  $('message-input').value = '';
  await renderMessages(true, false);
  flushPendingMessages().catch(() => {});
}

function closeStickerDrawer() { $('sticker-drawer')?.classList.add('hidden'); }
function closeLightbox() { $('media-lightbox')?.classList.add('hidden'); }
function closeWaStatusViewer() { $('status-viewer-overlay')?.classList.add('hidden'); }
function exitCallSelectMode() { callSelectMode = false; selectedCallIds.clear(); }
async function closeActiveCall() { $('call-overlay')?.classList.add('hidden'); $('floating-call')?.classList.add('hidden'); activeCall = null; }
async function refreshStoriesStrip() {}
async function loadStatuses() {}
async function loadCallHistory() {}
async function loadStickers() {}
function openFindFriends() {}
async function showFriendRequests() {}
async function saveProfile() {}
async function deleteMyAvatar() {}
function showIncomingCall() {}

function bindEvents() {
  ensureResponsiveThemeStyles();
  setupViewportSync();
  setupBackNavigationGuard();

  $('login-form').addEventListener('submit', async e => {
    e.preventDefault(); const button = $('login-submit'); setBusy(button, true, 'Masuk…');
    try { await login($('login-username').value, $('login-password').value); }
    catch (error) { toast(error.message, 'error'); } finally { setBusy(button, false); }
  });

  document.querySelectorAll('.nav-item').forEach(btn => {
    if (btn.dataset.view) btn.addEventListener('click', () => setView(btn.dataset.view));
  });
  $('my-avatar-button').addEventListener('click', () => setView('settings'));
  $('chat-back').addEventListener('click', () => leaveChatScreen());

  $('composer').addEventListener('submit', async e => {
    e.preventDefault();
    const body = $('message-input').value.trim();
    if (!body) return;
    try { await sendMessage({ body, kind:'text' }); } catch (error) { toast(error.message, 'error'); }
  });

  document.addEventListener('click', e => {
    if (e.target.closest('[data-close-modal]') || e.target.id === 'modal-root') closeModal();
  });
}

async function boot() {
  bindEvents();
  setTheme(localStorage.getItem('putxz-theme') || 'liquid-glass', localStorage.getItem('putxz-mode') || 'light');
  try {
    await loadConfig();
    const { data:{ session: current } } = await supabase.auth.getSession();
    if (current?.user) { session = current; me = current.user; await loadMyProfile(); await startApplication(); }
    else showScreen('login');
  } catch (error) {
    showScreen('login');
    toast(error.message || 'Gagal memuat konfigurasi aplikasi.', 'error');
  }
}

boot();
