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
let activeChatAlertAudio = null;
let nativeChannelsReady = false;
let musicQueue = [];
let currentMusicIndex = -1;
let musicSearchSequence = 0;
let musicObjectUrl = null;
let currentMusicTrack = null;
let previousAppView = 'chats';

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
   MOBILE FIT, SCROLL FIX SEMUA DEVICE & BOTTOM-NAV FIXED KE BAWAH
   ============================================================================ */
function ensureResponsiveThemeStyles() {
  if (document.getElementById('putxz-theme-viewport-fix')) return;
  const style = document.createElement('style');
  style.id = 'putxz-theme-viewport-fix';
  style.textContent = `
    *, *::before, *::after {
      box-sizing: border-box;
    }

    html {
      width: 100%;
      max-width: 100vw;
      overflow-x: hidden;
      margin: 0;
      padding: 0;
    }

    body {
      width: 100%;
      max-width: 100vw;
      min-height: 100dvh;
      overflow-x: hidden;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-y;
      margin: 0;
      padding: 0;
    }

    .field-select,
    select.field-select {
      appearance: none;
      -webkit-appearance: none;
      background-color: var(--surface-2, rgba(128,128,128,0.12)) !important;
      color: var(--text, inherit) !important;
      border: 1px solid var(--border, rgba(128,128,128,0.25)) !important;
      border-radius: var(--radius, 14px) !important;
      padding: 12px 14px !important;
      font-family: inherit !important;
      font-size: 0.94rem !important;
      width: 100%;
      max-width: 100%;
    }
    .field-select option {
      background-color: var(--surface, #1c1a24);
      color: var(--text, #f5f5f7);
    }

    .owner-account-browser {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 260px;
      overflow-y: auto;
      overflow-x: hidden;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-y;
      width: 100%;
      max-width: 100%;
      padding: 8px;
      border-radius: var(--radius, 14px);
      background: var(--surface-2, rgba(128,128,128,0.1));
      border: 1px solid var(--border, rgba(128,128,128,0.22));
      box-shadow: var(--shadow, none);
    }
    .owner-account-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      width: 100%;
      max-width: 100%;
      min-width: 0;
      text-align: left;
      padding: 10px 12px;
      border-radius: calc(var(--radius, 14px) - 2px);
      background: var(--surface, rgba(255,255,255,0.04));
      color: var(--text, inherit);
      border: 1px solid var(--border, rgba(128,128,128,0.18));
      cursor: pointer;
    }
    .owner-account-item.selected {
      border-color: var(--accent, #7c4dff);
      background: color-mix(in srgb, var(--accent, #7c4dff) 16%, var(--surface, transparent));
      box-shadow: 0 0 0 1px var(--accent, #7c4dff);
    }
    .owner-account-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex: 1;
    }
    .owner-account-meta {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }
    .owner-account-meta strong {
      font-size: 0.92rem;
      color: var(--text, inherit);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .owner-account-meta small {
      font-size: 0.78rem;
      color: var(--muted, #9a96a6);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .owner-account-badge {
      font-size: 0.72rem;
      font-weight: 600;
      padding: 4px 9px;
      border-radius: 999px;
      background: var(--surface-2, rgba(128,128,128,0.16));
      color: var(--text, inherit);
      border: 1px solid var(--border, rgba(128,128,128,0.22));
      flex-shrink: 0;
    }
    .owner-account-item.selected .owner-account-badge {
      background: var(--accent, #7c4dff);
      color: #fff;
      border-color: var(--accent, #7c4dff);
    }
    .sound-icon-chip {
      width: 36px;
      height: 36px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--surface-2, rgba(128,128,128,0.18));
      border: 1px solid var(--border, rgba(128,128,128,0.22));
      font-size: 0.95rem;
      flex-shrink: 0;
    }
    .sound-picker-trigger {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      width: 100%;
      max-width: 100%;
      min-width: 0;
      text-align: left;
      padding: 11px 14px;
      border-radius: var(--radius, 14px);
      background: var(--surface-2, rgba(128,128,128,0.12));
      color: var(--text, inherit);
      border: 1px solid var(--border, rgba(128,128,128,0.25));
      cursor: pointer;
    }

    /* SHELL UTAMA */
    #app-shell {
      position: relative !important;
      width: 100% !important;
      max-width: 100vw !important;
      min-height: var(--vvh, 100dvh) !important;
      height: auto !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: visible !important;
    }
    #app-shell .topbar {
      position: sticky !important;
      top: 0 !important;
      z-index: 20 !important;
      width: 100% !important;
      max-width: 100% !important;
      padding-left: 14px !important;
      padding-right: 14px !important;
      padding-top: max(10px, env(safe-area-inset-top, 10px));
      flex-shrink: 0 !important;
    }
    #app-shell .view {
      width: 100% !important;
      max-width: 100% !important;
      flex: 1 1 auto !important;
      height: auto !important;
      max-height: none !important;
      overflow-y: visible !important;
      overflow-x: hidden !important;
      touch-action: pan-y !important;
      padding-left: 14px !important;
      padding-right: 14px !important;
      padding-bottom: 104px !important;
    }

    /* BOTTOM-NAV FIXED KE BAWAH */
    #app-shell .bottom-nav {
      position: fixed !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      top: auto !important;
      transform: none !important;
      margin: 0 !important;
      width: 100% !important;
      max-width: 100vw !important;
      display: grid !important;
      grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
      align-items: center !important;
      gap: 4px !important;
      padding: 8px 10px max(10px, env(safe-area-inset-bottom, 10px)) !important;
      border-radius: 0 !important;
      z-index: 30 !important;
    }
    #app-shell .bottom-nav .nav-item {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      margin: 0 !important;
      padding: 8px 4px !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 3px !important;
      overflow: hidden !important;
    }
    #app-shell .bottom-nav .nav-item span,
    #app-shell .bottom-nav .nav-item small {
      display: block !important;
      width: 100% !important;
      text-align: center !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      font-size: 0.72rem !important;
    }

    #settings-content {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      overflow: visible !important;
    }
    .settings-card {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      overflow: hidden;
    }
    .settings-row {
      width: 100%;
      max-width: 100%;
      min-width: 0;
      gap: 10px;
    }
    .settings-row > div {
      min-width: 0;
      flex: 1;
    }
    .theme-grid {
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      gap: 10px !important;
      width: 100% !important;
      max-width: 100% !important;
    }
    .theme-choice {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      overflow: hidden !important;
      word-break: break-word !important;
      padding: 12px !important;
    }
    .theme-choice strong,
    .theme-choice small {
      display: block;
      width: 100%;
      overflow-wrap: break-word;
      word-break: break-word;
    }

    /* CHAT SCREEN */
    #chat-screen {
      position: fixed !important;
      left: 0 !important;
      right: 0 !important;
      width: 100% !important;
      max-width: 100vw !important;
      top: var(--vvt, 0px) !important;
      height: var(--vvh, 100dvh) !important;
      max-height: var(--vvh, 100dvh) !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      padding: 0 !important;
      z-index: 40;
    }
    #chat-screen.hidden,
    #app-shell.hidden {
      display: none !important;
    }
    #chat-screen .chat-header {
      width: 100% !important;
      max-width: 100% !important;
      flex-shrink: 0 !important;
      padding-top: max(10px, env(safe-area-inset-top, 10px)) !important;
      z-index: 12;
    }
    #chat-screen #in-chat-search-bar {
      width: 100% !important;
      flex-shrink: 0 !important;
      z-index: 11;
    }
    #chat-screen #chat-message-list {
      width: 100% !important;
      max-width: 100% !important;
      flex: 1 1 0% !important;
      min-height: 0 !important;
      height: 0 !important;
      overflow-y: scroll !important;
      overflow-x: hidden !important;
      overflow-anchor: none !important;
      -webkit-overflow-scrolling: touch !important;
      touch-action: pan-y !important;
      overscroll-behavior-y: contain;
      padding-bottom: 14px !important;
    }
    #chat-screen #reply-bar,
    #chat-screen #recording-bar {
      width: 100% !important;
      flex-shrink: 0 !important;
    }
    #chat-screen .composer-wrap,
    #chat-screen #composer {
      width: 100% !important;
      max-width: 100% !important;
      flex-shrink: 0 !important;
      padding-bottom: max(10px, env(safe-area-inset-bottom, 10px)) !important;
      z-index: 12;
    }

    #modal-root {
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch !important;
      touch-action: pan-y !important;
    }
    #modal-card {
      max-height: 86dvh !important;
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch !important;
      touch-action: pan-y !important;
    }

    .sticker-drawer {
      width: 100%;
      max-width: 100%;
      flex-shrink: 0;
      height: min(40vh, 300px);
      display: flex;
      flex-direction: column;
      background: var(--surface, #17161e);
      border-top: 1px solid var(--border, rgba(255,255,255,0.12));
      padding-bottom: max(8px, env(safe-area-inset-bottom, 8px));
      z-index: 14;
      user-select: none;
    }
    .sticker-drawer.hidden {
      display: none !important;
    }
    .sticker-pack-bar {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      flex-shrink: 0;
    }
    .sticker-pack-bar::-webkit-scrollbar {
      display: none;
    }
    .sticker-tab-btn {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted, #9a96a6);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      cursor: pointer;
      padding: 4px;
    }
    .sticker-tab-btn.active {
      background: var(--surface-2, rgba(128,128,128,0.18));
      color: var(--text, #fff);
      border-color: var(--border, rgba(255,255,255,0.14));
    }
    .sticker-tab-btn img {
      width: 26px;
      height: 26px;
      object-fit: contain;
    }
    .sticker-bar-actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .sticker-drawer-body {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-y;
      padding: 8px 10px 14px;
    }
    .sticker-section {
      margin-bottom: 14px;
    }
    .sticker-section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--muted, #a19db0);
      padding: 4px 2px 8px;
    }
    .sticker-tg-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 8px;
    }
    .sticker-tg-cell {
      aspect-ratio: 1 / 1;
      border-radius: 12px;
      border: none;
      background: transparent;
      padding: 4px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.12s ease, background 0.12s ease;
    }
    .sticker-tg-cell:active {
      transform: scale(0.92);
      background: var(--surface-2, rgba(128,128,128,0.18));
    }
    .sticker-tg-cell img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .sticker-create-tile {
      background: var(--surface-2, rgba(128,128,128,0.16));
      border: 1px dashed var(--border, rgba(255,255,255,0.2));
      color: var(--text, #fff);
      gap: 3px;
      font-size: 0.72rem;
      font-weight: 600;
    }

    /* LIGHTBOX MEDIA */
    #media-lightbox {
      position: fixed !important;
      inset: 0 !important;
      top: var(--vvt, 0px) !important;
      height: var(--vvh, 100dvh) !important;
      max-height: var(--vvh, 100dvh) !important;
      width: 100% !important;
      max-width: 100vw !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      overflow: hidden !important;
      padding: max(10px, env(safe-area-inset-top, 10px)) 12px max(12px, env(safe-area-inset-bottom, 12px)) !important;
      background: #000000 !important;
      z-index: 9999 !important;
    }
    #media-lightbox.hidden {
      display: none !important;
    }
    #media-lightbox .lightbox-head,
    #media-lightbox > div:first-child {
      width: 100% !important;
      max-width: 100% !important;
      flex-shrink: 0 !important;
    }
    #lightbox-stage {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      overflow: hidden !important;
      padding: 6px 0 !important;
    }
    #lightbox-stage img,
    #lightbox-stage video {
      max-width: 100% !important;
      max-height: 100% !important;
      object-fit: contain !important;
    }
    #lightbox-caption {
      flex-shrink: 0 !important;
      z-index: 7;
      color: #ffffff;
      background: rgba(24, 24, 34, 0.92);
      border: 1px solid rgba(255,255,255,0.16);
      padding: 10px 14px;
      border-radius: 14px;
      width: 100% !important;
      max-width: 100% !important;
      max-height: 22vh;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      text-align: center;
      margin: 6px 0 0 !important;
      font-size: 0.92rem;
      line-height: 1.38;
      word-break: break-word;
      overflow-wrap: break-word;
    }
    #lightbox-caption.hidden {
      display: none !important;
    }
  `;
  document.head.appendChild(style);
}

/* ============================================================================
   MEDIA STORAGE (IndexedDB): AUDIO TIDAK LAGI DISIMPAN DI localStorage
   ============================================================================ */
let mediaDbPromise = null;
function openPutxzMediaDB() {
  if (mediaDbPromise) return mediaDbPromise;
  mediaDbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Penyimpanan audio tidak didukung browser ini.'));
    const request = indexedDB.open('putxz-media-v1', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('sounds')) db.createObjectStore('sounds', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('music')) db.createObjectStore('music', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Gagal membuka penyimpanan audio.'));
  });
  return mediaDbPromise;
}
async function mediaDbPut(storeName, value) {
  const db = await openPutxzMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan audio.'));
    tx.onabort = () => reject(tx.error || new Error('Penyimpanan audio dibatalkan.'));
  });
}
async function mediaDbGet(storeName, id) {
  const db = await openPutxzMediaDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error('Gagal membaca penyimpanan audio.'));
  });
}
async function mediaDbGetAll(storeName) {
  const db = await openPutxzMediaDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error('Gagal membaca daftar audio.'));
  });
}
async function mediaDbDelete(storeName, id) {
  const db = await openPutxzMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error('Gagal menghapus audio.'));
  });
}
function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || '').split(',');
  if (parts.length < 2) throw new Error('Data suara lama tidak valid.');
  const mime = (parts[0].match(/data:([^;]+)/) || [])[1] || 'audio/mpeg';
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
async function migrateLegacySoundFiles() {
  for (const type of ['chat', 'call']) {
    const list = getSoundLibrary(type);
    let changed = false;
    const clean = [];
    for (const item of list) {
      if (item?.id && item.dataUrl) {
        try {
          await mediaDbPut('sounds', { id: item.id, blob: dataUrlToBlob(item.dataUrl), name: item.name || 'Suara', type });
          clean.push({ id: item.id, name: item.name || 'Suara', sub: item.sub || 'Suara kustom' });
          changed = true;
        } catch (error) { console.warn('Migrasi suara lama gagal:', error); clean.push(item); }
      } else if (item?.id) clean.push({ id: item.id, name: item.name || 'Suara', sub: item.sub || 'Suara kustom' });
    }
    if (changed) {
      try { saveLocalPrefs({ [`soundLibrary_${type}`]: clean }); } catch (error) { console.warn('Metadata suara lama belum dapat dirapikan:', error); }
    }
  }
}

function getLocalPrefs() {
  try {
    return JSON.parse(localStorage.getItem(`putxz-prefs-${me?.id || 'guest'}`) || '{}');
  } catch { return {}; }
}
function saveLocalPrefs(patch) {
  const next = { ...getLocalPrefs(), ...patch };
  localStorage.setItem(`putxz-prefs-${me?.id || 'guest'}`, JSON.stringify(next));
  return next;
}
function getChatMetaMap(key) {
  const prefs = getLocalPrefs();
  return prefs[key] || {};
}
function setChatMetaFlag(key, friendId, value) {
  const map = { ...getChatMetaMap(key) };
  if (value) map[friendId] = value;
  else delete map[friendId];
  saveLocalPrefs({ [key]: map });
}

function getRecentStickerIds() {
  try {
    const arr = JSON.parse(localStorage.getItem(`putxz-recent-stickers-${me?.id || 'guest'}`) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}
function pushRecentStickerId(stickerId) {
  if (!stickerId) return;
  const next = [stickerId, ...getRecentStickerIds().filter(id => id !== stickerId)].slice(0, 14);
  localStorage.setItem(`putxz-recent-stickers-${me?.id || 'guest'}`, JSON.stringify(next));
}

function getSeenStatusIds() {
  try {
    const arr = JSON.parse(localStorage.getItem(`putxz-seen-statuses-${me?.id || 'guest'}`) || '[]');
    return new Set(Array.isArray(arr) ? arr : []);
  } catch { return new Set(); }
}
function markStatusIdSeen(statusId) {
  if (!statusId) return;
  const set = getSeenStatusIds();
  set.add(statusId);
  localStorage.setItem(`putxz-seen-statuses-${me?.id || 'guest'}`, JSON.stringify([...set].slice(-300)));
}

/* ============================================================================
   HELPER PRIVASI ONLINE & TERAKHIR DILIHAT ALA WHATSAPP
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

/* ============================================================================
   DAFTAR SUARA KUSTOM
   ============================================================================ */
function getSoundLibrary(type) {
  const normalized = type === 'videocall' ? 'call' : type;
  const prefs = getLocalPrefs();
  const list = prefs[`soundLibrary_${normalized}`];
  return Array.isArray(list) ? list : [];
}
async function playCustomSoundById(id, { loop = false, type = 'chat' } = {}) {
  if (!id || id === 'default') return false;
  try {
    const record = await mediaDbGet('sounds', id);
    const legacy = getSoundLibrary(type).find(item => item.id === id && item.dataUrl);
    const blob = record?.blob || (legacy?.dataUrl ? dataUrlToBlob(legacy.dataUrl) : null);
    if (!blob) throw new Error('File suara tidak ditemukan. Impor ulang suaranya.');
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.__putxzObjectUrl = url;
    audio.preload = 'auto';
    audio.volume = 1;
    audio.loop = loop;
    audio.addEventListener('ended', () => URL.revokeObjectURL(url), { once: true });
    audio.addEventListener('error', () => URL.revokeObjectURL(url), { once: true });
    if (type === 'call') {
      stopCallRingtone();
      activeRingAudio = audio;
    } else {
      if (activeChatAlertAudio) {
        try { activeChatAlertAudio.pause(); } catch {}
        try { if (activeChatAlertAudio.__putxzObjectUrl) URL.revokeObjectURL(activeChatAlertAudio.__putxzObjectUrl); } catch {}
      }
      activeChatAlertAudio = audio;
    }
    await audio.play();
    return true;
  } catch (error) {
    console.debug('Custom sound playback:', error);
    return false;
  }
}
async function playSelectedCustomSound(type, options = {}) {
  const normalized = type === 'videocall' ? 'call' : type;
  const id = getSelectedSoundId(normalized);
  if (id === 'default') return false;
  return playCustomSoundById(id, { ...options, type: normalized });
}
function getSelectedSoundId(type) {
  const normalized = type === 'videocall' ? 'call' : type;
  const prefs = getLocalPrefs();
  return prefs[`selectedSoundId_${normalized}`] || 'default';
}
function getActiveCustomSound(type) {
  const normalized = type === 'videocall' ? 'call' : type;
  const selectedId = getSelectedSoundId(normalized);
  if (selectedId === 'default') return null;
  return getSoundLibrary(normalized).find(item => item.id === selectedId) || null;
}

/* ============================================================================
   ANTI-NOISE & ANTI-LEAK MIC PIPELINE
   ============================================================================ */
const RAW_MIC_CONSTRAINTS = {
  echoCancellation: { ideal: true },
  noiseSuppression: { ideal: true },
  autoGainControl: { ideal: false },
  channelCount: { ideal: 1 },
  sampleRate: { ideal: 48000 }
};

function createCleanMicPipeline(rawStream) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return {
      stream: rawStream,
      cleanup: () => rawStream.getTracks().forEach(t => t.stop())
    };
  }

  const ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const source = ctx.createMediaStreamSource(rawStream);

  const highPass = ctx.createBiquadFilter();
  highPass.type = 'highpass';
  highPass.frequency.value = 165;
  highPass.Q.value = 0.85;

  const lowPass = ctx.createBiquadFilter();
  lowPass.type = 'lowpass';
  lowPass.frequency.value = 7200;
  lowPass.Q.value = 0.7;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -24;
  compressor.knee.value = 18;
  compressor.ratio.value = 3.5;
  compressor.attack.value = 0.008;
  compressor.release.value = 0.18;

  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.4;

  const gateGain = ctx.createGain();
  gateGain.gain.value = 0.015;

  const destination = ctx.createMediaStreamDestination();

  source.connect(highPass);
  highPass.connect(lowPass);
  lowPass.connect(analyser);
  lowPass.connect(gateGain);
  gateGain.connect(compressor);
  compressor.connect(destination);

  const dataArray = new Float32Array(analyser.fftSize);
  const OPEN_THRESHOLD = 0.016;
  const CLOSE_THRESHOLD = 0.011;
  const HOLD_MS = 270;
  let lastSpeechAt = 0;
  let gateOpen = false;
  let closed = false;

  const gateTimer = setInterval(() => {
    if (closed) return;
    analyser.getFloatTimeDomainData(dataArray);
    let sumSq = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sumSq += dataArray[i] * dataArray[i];
    }
    const rms = Math.sqrt(sumSq / dataArray.length);
    const now = performance.now();

    if (rms >= OPEN_THRESHOLD || (gateOpen && rms >= CLOSE_THRESHOLD)) {
      lastSpeechAt = now;
      if (!gateOpen) {
        gateOpen = true;
        gateGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.014);
      }
    } else if (gateOpen && now - lastSpeechAt > HOLD_MS) {
      gateOpen = false;
      gateGain.gain.setTargetAtTime(0.012, ctx.currentTime, 0.045);
    }
  }, 25);

  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearInterval(gateTimer);
    try { rawStream.getTracks().forEach(t => t.stop()); } catch {}
    try { destination.stream.getTracks().forEach(t => t.stop()); } catch {}
    try { source.disconnect(); } catch {}
    try { ctx.close(); } catch {}
  };

  return {
    stream: destination.stream,
    cleanup
  };
}

function stopCallRingtone() {
  if (ringtoneInterval) clearInterval(ringtoneInterval);
  ringtoneInterval = null;
  if (activeRingAudio) {
    try { activeRingAudio.pause(); activeRingAudio.currentTime = 0; } catch {}
    try { if (activeRingAudio.__putxzObjectUrl) URL.revokeObjectURL(activeRingAudio.__putxzObjectUrl); } catch {}
    activeRingAudio = null;
  }
}

/* ============================================================================
   NATIVE ANDROID CAPACITOR LOCAL NOTIFICATIONS (STREAM NOTIFIKASI HP)
   ============================================================================ */
function getCapacitorLocalNotifications() {
  return window.Capacitor?.Plugins?.LocalNotifications || null;
}

async function initNativeNotificationChannels() {
  const LocalNotif = getCapacitorLocalNotifications();
  if (!LocalNotif) return false;
  try {
    await LocalNotif.requestPermissions();
    await LocalNotif.createChannel({
      id: 'putxz_chat_notif',
      name: 'Notifikasi Chat',
      description: 'Pesan masuk Putxz Massager',
      importance: 5,
      visibility: 1,
      vibration: true
    });
    await LocalNotif.createChannel({
      id: 'putxz_call_notif',
      name: 'Panggilan Masuk',
      description: 'Panggilan suara & video Putxz Massager',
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

async function sendNativeAndroidNotification({ title, body, channelId, extra = {} }) {
  const LocalNotif = getCapacitorLocalNotifications();
  if (!LocalNotif) return false;
  try {
    if (!nativeChannelsReady) {
      await initNativeNotificationChannels();
    }
    const notifId = Math.floor((Date.now() % 2000000000) + Math.random() * 999);
    await LocalNotif.schedule({
      notifications: [
        {
          id: notifId,
          title,
          body,
          channelId,
          schedule: { at: new Date(Date.now() + 60) },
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
  const body = `Nada: ${soundLabel} (Stream Notifikasi Sistem HP)`;
  const channelId = isCall ? 'putxz_call_notif' : 'putxz_chat_notif';

  await requestNotificationPermissionIfNeeded();
  const sentNative = await sendNativeAndroidNotification({ title, body, channelId });
  if (sentNative) return;

  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    try {
      const reg = await navigator.serviceWorker.ready;
      const avatarPng = await buildNotificationAvatarPng(profile);
      const badgePng = buildNotificationBadgePng();
      await reg.showNotification(title, {
        body,
        icon: avatarPng,
        badge: badgePng,
        tag: `putxz-preview-${type}`,
        renotify: true,
        silent: false,
        vibrate: [150, 70, 150]
      });
    } catch {}
  }
}

/* ============================================================================
   SYSTEM NOTIFICATIONS (NATIVE ANDROID CHANNEL / WEB SW NOTIFICATION)
   ============================================================================ */
let cachedBadgePng = null;
function buildNotificationBadgePng() {
  if (cachedBadgePng) return cachedBadgePng;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(14, 18, 68, 52, 16);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(28, 70);
    ctx.lineTo(22, 84);
    ctx.lineTo(44, 70);
    ctx.closePath();
    ctx.fill();
    cachedBadgePng = canvas.toDataURL('image/png');
    return cachedBadgePng;
  } catch {
    return '/icon.svg';
  }
}

async function buildNotificationAvatarPng(person) {
  const name = person?.display_name || person?.username || 'P';
  const letter = initials(name);
  const avatarUrl = person?.avatar_path && supabase
    ? supabase.storage.from('avatars').getPublicUrl(person.avatar_path).data.publicUrl
    : null;

  const drawFallback = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 192, 192);
    grad.addColorStop(0, '#7c4dff');
    grad.addColorStop(1, '#ec4899');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(96, 96, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 96, 102);
    return canvas.toDataURL('image/png');
  };

  if (!avatarUrl) return drawFallback();

  return await new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(avatarUrl), 1800);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 192;
        canvas.height = 192;
        const ctx = canvas.getContext('2d');
        ctx.beginPath();
        ctx.arc(96, 96, 96, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        const scale = Math.max(192 / img.width, 192 / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (192 - w) / 2, (192 - h) / 2, w, h);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(avatarUrl);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(drawFallback());
    };
    img.src = avatarUrl;
  });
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
  const customSoundPlaying = !muteAll && document.visibilityState === 'visible'
    ? await playSelectedCustomSound('chat') : false;

  // 1. Prioritaskan Native Capacitor LocalNotifications (masuk stream Notifikasi Android)
  const sentNative = await sendNativeAndroidNotification({
    title: sender.display_name,
    body: preview,
    channelId: (muteAll || customSoundPlaying) ? 'putxz_silent_notif' : 'putxz_chat_notif',
    extra: { kind: 'chat', senderId: sender.id, conversationId: message.conversation_id }
  });
  if (sentNative) return;

  // 2. Fallback Browser / PWA Service Worker Notification (tanpa audio media)
  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    try {
      const reg = await navigator.serviceWorker.ready;
      const { data: { session: currentSess } } = await supabase.auth.getSession();
      const avatarPng = await buildNotificationAvatarPng(sender);
      const badgePng = buildNotificationBadgePng();

      let previewImage = undefined;
      if (message.kind === 'image' && message.media_path) {
        previewImage = await getSignedMedia(message.media_path, 'chat-media') || undefined;
      }

      await reg.showNotification(sender.display_name, {
        body: preview,
        icon: avatarPng,
        badge: badgePng,
        image: previewImage,
        tag: `putxz-chat-${sender.id}`,
        renotify: true,
        silent: muteAll || customSoundPlaying,
        timestamp: message.created_at ? new Date(message.created_at).getTime() : Date.now(),
        vibrate: muteAll || customSoundPlaying ? undefined : [150, 70, 150],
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
          { action: 'open_chat', title: 'Buka chat' },
          { action: 'mark_read', title: 'Tandai dibaca' }
        ]
      });
    } catch (e) {
      console.debug('SW notif chat:', e);
    }
  }
}

async function showSystemCallNotification(caller, call) {
  const prefs = getLocalPrefs();
  const muteAll = Boolean(prefs.muteAllCallSounds);
  const isVideo = call.kind === 'video';
  const bodyText = isVideo ? 'Panggilan video masuk · Putxz Massager' : 'Panggilan suara masuk · Putxz Massager';
  const customSoundPlaying = !muteAll && document.visibilityState === 'visible'
    ? await playSelectedCustomSound('call', { loop: true }) : false;

  // 1. Prioritaskan Native Capacitor LocalNotifications (masuk stream Notifikasi Android)
  const sentNative = await sendNativeAndroidNotification({
    title: caller.display_name,
    body: bodyText,
    channelId: (muteAll || customSoundPlaying) ? 'putxz_silent_notif' : 'putxz_call_notif',
    extra: { kind: 'call', callId: call.id, callerId: caller.id }
  });
  if (sentNative) return;

  // 2. Fallback Browser / PWA Service Worker Notification
  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    try {
      const reg = await navigator.serviceWorker.ready;
      const { data: { session: currentSess } } = await supabase.auth.getSession();
      const avatarPng = await buildNotificationAvatarPng(caller);
      const badgePng = buildNotificationBadgePng();

      await reg.showNotification(caller.display_name, {
        body: bodyText,
        icon: avatarPng,
        badge: badgePng,
        tag: `putxz-call-${call.id}`,
        requireInteraction: true,
        renotify: true,
        silent: muteAll || customSoundPlaying,
        vibrate: muteAll || customSoundPlaying ? undefined : [320, 140, 320, 140, 320],
        data: {
          kind: 'call',
          callId: call.id,
          callerId: caller.id,
          supabaseUrl: publicSupabaseConfig.url,
          publishableKey: publicSupabaseConfig.key,
          accessToken: currentSess?.access_token || ''
        },
        actions: [
          { action: 'accept_call', title: 'Angkat' },
          { action: 'decline_call', title: 'Tolak' }
        ]
      });
    } catch (e) {
      console.debug('SW notif call:', e);
    }
  }
}

/* ============================================================================
   KEYBOARD VIEWPORT & TOMBOL BACK HP
   ============================================================================ */
window.addEventListener('pagehide', () => {
  try { $('music-audio')?.pause(); } catch {}
  if (musicObjectUrl) { URL.revokeObjectURL(musicObjectUrl); musicObjectUrl = null; }
  stopCallRingtone();
});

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
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', sync);
    window.visualViewport.addEventListener('scroll', sync);
  }
  window.addEventListener('resize', sync);
  window.addEventListener('orientationchange', () => setTimeout(sync, 120));
}

function setupBackNavigationGuard() {
  history.replaceState({ screen: 'root' }, '');
  history.pushState({ screen: 'home' }, '');
  window.addEventListener('popstate', async () => {
    if (!$('media-lightbox').classList.contains('hidden')) {
      closeLightbox();
      history.pushState({ screen: currentChat ? 'chat' : 'home' }, '');
      return;
    }
    if (!$('status-viewer-overlay').classList.contains('hidden')) {
      closeWaStatusViewer();
      history.pushState({ screen: currentChat ? 'chat' : 'home' }, '');
      return;
    }
    if ($('sticker-drawer') && !$('sticker-drawer').classList.contains('hidden')) {
      closeStickerDrawer();
      history.pushState({ screen: currentChat ? 'chat' : 'home' }, '');
      return;
    }
    if (!$('modal-root').classList.contains('hidden')) {
      closeModal();
      history.pushState({ screen: currentChat ? 'chat' : 'home' }, '');
      return;
    }
    if (callSelectMode) {
      exitCallSelectMode();
      history.pushState({ screen: 'home' }, '');
      return;
    }
    if ($('music-screen') && !$('music-screen').classList.contains('hidden')) {
      closeMusicDashboard();
      history.pushState({ screen: 'home' }, '');
      return;
    }
    if (!$('chat-screen').classList.contains('hidden') && currentChat) {
      await leaveChatScreen();
      history.pushState({ screen: 'home' }, '');
      return;
    }
  });
}

let toastTimer = null;
function toast(message, type = '') {
  const root = $('toast-root');
  if (!root) return;
  // Keep one toast visible; rapid taps (e.g. cycling UI themes) should not
  // leave a wall of stale notifications covering the settings screen.
  root.replaceChildren();
  const node = document.createElement('div');
  node.className = `toast ${type}`;
  node.textContent = message;
  root.appendChild(node);
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (node.isConnected) node.remove();
    toastTimer = null;
  }, 2600);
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
  $('music-screen')?.classList.toggle('hidden', name !== 'music');
}
function setView(view) {
  activeView = view;
  document.querySelectorAll('.nav-item').forEach(btn => btn.classList.toggle('active', btn.dataset.view === view));
  document.querySelectorAll('.view').forEach(section => {
    const isTarget = section.id === `view-${view}`;
    section.classList.toggle('active-view', isTarget);
  });
  window.scrollTo(0, 0);
  const titles = { chats:'Your Chats', status:'Status', calls:'Riwayat Call', settings:'Pengaturan' };
  $('top-title').textContent = titles[view] || 'Your Chats';
  if (view === 'status') loadStatuses();
  if (view === 'calls') loadCallHistory();
  if (view === 'settings') renderSettings();
  showScreen('app');
}
/* ============================================================================
   MUSIC DASHBOARD + PLAYER
   - Audio HTML element stays alive while switching back to chat.
   - Search/stream API is proxied through /api/music to an optional Kotlin bridge.
   ============================================================================ */
function openMusicDashboard() {
  if ($('music-screen').classList.contains('hidden')) {
    previousAppView = activeView || 'chats';
    history.pushState({ screen: 'music' }, '');
  }
  showScreen('music');
  renderLocalMusicLibrary().catch(error => console.debug('Music library:', error));
  updateMusicPlayerUi();
}
function closeMusicDashboard() {
  $('music-screen')?.classList.add('hidden');
  showScreen('app');
  setView(previousAppView || 'chats');
}
function musicArtwork(track, className = 'music-cover') {
  const image = track?.thumbnail || track?.artwork || track?.image || '';
  if (image && /^https:\/\//i.test(image)) return `<div class="${className}"><img src="${escapeHtml(image)}" alt="" loading="lazy"></div>`;
  const initialsText = escapeHtml((track?.title || '♪').slice(0, 1).toUpperCase());
  return `<div class="${className} music-cover-fallback"><span>${initialsText}</span></div>`;
}
function normalizeMusicTrack(raw, index = 0) {
  const id = String(raw?.id || raw?.videoId || raw?.video_id || raw?.url || `track-${index}`);
  return {
    id,
    title: String(raw?.title || raw?.name || 'Tanpa judul'),
    artist: String(raw?.artist || raw?.author || raw?.artists?.map?.(a => a.name || a).join(', ') || 'Artis tidak diketahui'),
    thumbnail: raw?.thumbnail || raw?.artwork || raw?.image || raw?.thumbnails?.[0]?.url || '',
    duration: String(raw?.duration || raw?.durationText || ''),
    audioUrl: raw?.audioUrl || raw?.audio_url || raw?.streamUrl || raw?.stream_url || '',
    source: raw?.source || 'Metrolist bridge',
    raw
  };
}
function renderMusicTrackRows(tracks, containerId) {
  const container = $(containerId);
  if (!container) return;
  if (!tracks.length) {
    container.innerHTML = '<div class="music-empty">Belum ada lagu di sini.</div>';
    return;
  }
  container.innerHTML = tracks.map((track, index) => `
    <button type="button" class="music-track-row" data-music-track-index="${index}" data-music-container="${containerId}">
      ${musicArtwork(track, 'music-track-art')}
      <span class="music-track-copy"><strong>${escapeHtml(track.title)}</strong><small>${escapeHtml(track.artist)}${track.duration ? ` · ${escapeHtml(track.duration)}` : ''}</small></span>
      <span class="music-track-play">▶</span>
    </button>
  `).join('');
  container.querySelectorAll('[data-music-track-index]').forEach(button => button.addEventListener('click', () => {
    const track = tracks[Number(button.dataset.musicTrackIndex)];
    if (track) playMusicTrack(track, tracks).catch(error => toast(error.message || 'Lagu gagal diputar.', 'error'));
  }));
}
async function renderLocalMusicLibrary() {
  const stored = await mediaDbGetAll('music');
  const tracks = stored.map((item, index) => ({
    id: item.id, title: item.title || item.name || 'Audio lokal', artist: item.artist || 'File perangkat',
    thumbnail: item.thumbnail || '', duration: item.duration || '', blob: item.blob, local: true, _index: index
  }));
  renderMusicTrackRows(tracks, 'music-local-list');
}
async function searchMetrolistMusic(query) {
  const seq = ++musicSearchSequence;
  const q = String(query || '').trim();
  if (!q) return toast('Tulis judul lagu atau nama artis dulu.', 'error');
  $('music-search-status').textContent = 'Mencari lagu…';
  $('music-search-results').classList.remove('hidden');
  $('music-search-results-list').innerHTML = '<div class="music-empty">Menghubungi music backend…</div>';
  try {
    const response = await fetch(`/api/music?action=search&q=${encodeURIComponent(q)}`, { cache: 'no-store' });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || 'Music backend belum tersedia.');
    if (seq !== musicSearchSequence) return;
    const items = Array.isArray(payload) ? payload : (payload.items || payload.results || payload.data || []);
    const tracks = items.map(normalizeMusicTrack);
    $('music-search-status').textContent = `${tracks.length} hasil`;
    renderMusicTrackRows(tracks, 'music-search-results-list');
  } catch (error) {
    if (seq !== musicSearchSequence) return;
    $('music-search-status').textContent = 'Backend belum tersambung';
    $('music-search-results-list').innerHTML = `<div class="music-empty">${escapeHtml(error.message)}<br><small>InnerTubeX perlu dijalankan di backend Kotlin/JVM, lalu sambungkan lewat METROLIST_API_URL di Vercel.</small></div>`;
  }
}
async function playMusicTrack(track, queue = [track]) {
  if (!track) return;
  let sourceUrl = track.audioUrl || '';
  if (musicObjectUrl) { URL.revokeObjectURL(musicObjectUrl); musicObjectUrl = null; }
  if (track.local && track.blob) {
    musicObjectUrl = URL.createObjectURL(track.blob);
    sourceUrl = musicObjectUrl;
  } else if (!sourceUrl && track.id) {
    const response = await fetch(`/api/music?action=stream&id=${encodeURIComponent(track.id)}`, { cache: 'no-store' });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || 'Stream lagu tidak tersedia.');
    sourceUrl = payload.audioUrl || payload.audio_url || payload.streamUrl || payload.stream_url || '';
  }
  if (!sourceUrl || !/^https:\/\//i.test(sourceUrl) && !sourceUrl.startsWith('blob:')) {
    throw new Error('Backend belum mengirim URL audio yang dapat diputar.');
  }
  musicQueue = queue;
  currentMusicIndex = Math.max(0, queue.findIndex(item => String(item.id) === String(track.id)));
  currentMusicTrack = track;
  const audio = $('music-audio');
  audio.src = sourceUrl;
  audio.load();
  await audio.play();
  if ('mediaSession' in navigator && 'MediaMetadata' in window) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title, artist: track.artist, album: 'Putxz Music',
      artwork: track.thumbnail ? [{ src: track.thumbnail, sizes: '512x512', type: 'image/jpeg' }] : []
    });
    try { navigator.mediaSession.setActionHandler('play', () => audio.play()); } catch {}
    try { navigator.mediaSession.setActionHandler('pause', () => audio.pause()); } catch {}
    try { navigator.mediaSession.setActionHandler('nexttrack', playNextMusicTrack); } catch {}
    try { navigator.mediaSession.setActionHandler('previoustrack', playPreviousMusicTrack); } catch {}
  }
  updateMusicPlayerUi();
}
async function playNextMusicTrack() {
  if (!musicQueue.length) return;
  const next = (currentMusicIndex + 1) % musicQueue.length;
  await playMusicTrack(musicQueue[next], musicQueue);
}
async function playPreviousMusicTrack() {
  if (!musicQueue.length) return;
  const next = (currentMusicIndex - 1 + musicQueue.length) % musicQueue.length;
  await playMusicTrack(musicQueue[next], musicQueue);
}
function updateMusicPlayerUi() {
  const track = currentMusicTrack;
  $('music-now-title').textContent = track?.title || 'Belum ada lagu diputar';
  $('music-now-artist').textContent = track?.artist || 'Cari musik atau impor audio';
  $('music-now-art').innerHTML = track?.thumbnail && /^https:\/\//i.test(track.thumbnail)
    ? `<img src="${escapeHtml(track.thumbnail)}" alt="" loading="lazy">`
    : `<span>${escapeHtml((track?.title || '♪').slice(0, 1).toUpperCase())}</span>`;
  $('music-play-toggle').textContent = $('music-audio').paused ? '▶' : 'Ⅱ';
  $('music-mini-player').classList.toggle('has-track', Boolean(track));
}
async function importLocalMusicFiles(files) {
  const selected = Array.from(files || []).filter(file => file.type.startsWith('audio/') || /\.(mp3|m4a|aac|ogg|opus|wav|flac|webm)$/i.test(file.name || ''));
  if (!selected.length) return toast('Pilih file audio yang didukung.', 'error');
  try {
    for (const file of selected) {
      const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await mediaDbPut('music', { id, title: file.name.replace(/\.[^.]+$/, ''), artist: 'File perangkat', blob: file, addedAt: Date.now() });
    }
    await renderLocalMusicLibrary();
    toast(`${selected.length} file audio ditambahkan ke koleksi.`, 'success');
  } catch (error) { toast(error.message || 'Gagal menyimpan file audio.', 'error'); }
}
function setupMusicDashboard() {
  $('music-back').addEventListener('click', () => history.back());
  $('music-search-form').addEventListener('submit', event => {
    event.preventDefault();
    searchMetrolistMusic($('music-search-input').value);
  });
  $('music-import-button').addEventListener('click', () => $('music-import-input').click());
  $('music-import-input').addEventListener('change', event => {
    importLocalMusicFiles(event.target.files);
    event.target.value = '';
  });
  $('music-play-toggle').addEventListener('click', async () => {
    const audio = $('music-audio');
    if (!currentMusicTrack) return;
    if (audio.paused) await audio.play().catch(error => toast(error.message, 'error'));
    else audio.pause();
    updateMusicPlayerUi();
  });
  $('music-next').addEventListener('click', () => playNextMusicTrack().catch(error => toast(error.message, 'error')));
  $('music-previous').addEventListener('click', () => playPreviousMusicTrack().catch(error => toast(error.message, 'error')));
  $('music-audio').addEventListener('play', updateMusicPlayerUi);
  $('music-audio').addEventListener('pause', updateMusicPlayerUi);
  $('music-audio').addEventListener('ended', () => playNextMusicTrack().catch(() => updateMusicPlayerUi()));
  $('music-audio').addEventListener('timeupdate', () => {
    const audio = $('music-audio');
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      $('music-progress').style.width = `${(audio.currentTime / audio.duration) * 100}%`;
    }
  });
  document.querySelectorAll('#music-screen [data-music-query]').forEach(button => button.addEventListener('click', () => {
    $('music-search-input').value = button.dataset.musicQuery;
    searchMetrolistMusic(button.dataset.musicQuery);
  }));
  $('music-import-inline').addEventListener('click', () => $('music-import-input').click());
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
    const ext = name.split('.').pop();
    const fallbackMime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'gif' ? 'image/gif' : 'image/jpeg';
    return { kind: 'image', contentType: rawType || fallbackMime };
  }
  if (rawType.startsWith('video/') || /\.(mp4|mov|m4v|webm|3gp|3gpp|mkv|avi|mpeg|mpg|ts|flv)$/.test(name)) {
    const ext = name.split('.').pop();
    const fallbackMime = ext === 'webm' ? 'video/webm' : ext === 'mov' ? 'video/quicktime' : ext === '3gp' ? 'video/3gpp' : 'video/mp4';
    return { kind: 'video', contentType: rawType || fallbackMime };
  }
  if (rawType.startsWith('audio/') || /\.(mp3|m4a|ogg|opus|wav|aac|webm|flac)$/.test(name)) {
    const ext = name.split('.').pop();
    const fallbackMime = ext === 'mp3' ? 'audio/mpeg' : ext === 'm4a' ? 'audio/mp4' : ext === 'ogg' ? 'audio/ogg' : 'audio/webm';
    return { kind: 'audio', contentType: rawType || fallbackMime };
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
  showScreen('app');
  $('greeting').textContent = `Welcome back, ${profile.display_name}`;
  await refreshFriends();
  await loadBlockedUsers();
  await loadFriendRequests();
  await refreshStoriesStrip();
  await renderChatList();
  await loadStickers();
  migrateLegacySoundFiles().catch(error => console.debug('Sound migration:', error));
  startHeartbeat();
  subscribeFriendsAndCalls();
  requestNotificationPermissionIfNeeded();
  flushPendingMessages().catch(() => {});

  const LocalNotif = getCapacitorLocalNotifications();
  if (LocalNotif && typeof LocalNotif.addListener === 'function') {
    try {
      const listenerResult = LocalNotif.addListener('localNotificationActionPerformed', (notificationAction) => {
        const extra = notificationAction?.notification?.extra;
        if (extra?.senderId) openChat(extra.senderId);
        if (extra?.kind === 'call' && extra?.callerId) {
          const caller = friends.find(friend => friend.id === extra.callerId);
          if (caller && extra.callId) toast(`Panggilan dari ${caller.display_name}. Buka aplikasi untuk mengangkat.`, 'success');
        }
      });
      if (listenerResult && typeof listenerResult.then === 'function') listenerResult.catch(error => console.debug('Native notification listener:', error));
    } catch (error) {
      console.debug('Native notification listener tidak tersedia:', error);
    }
  }

  const params = new URLSearchParams(window.location.search);
  const openChatParam = params.get('chat');
  if (openChatParam) {
    history.replaceState({ screen: 'home' }, '', '/');
    setTimeout(() => openChat(openChatParam), 300);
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
      try { await refreshFriends(); await loadFriendRequests(); await renderChatList(); await refreshStoriesStrip(); } catch (e) { console.warn(e); }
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
        stopCallRingtone();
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
  if (lastSeenMode !== 'nobody') {
    patch.last_seen_at = nowIso;
  }
  const { error } = await supabase.from('profiles').update(patch).eq('id', me.id);
  if (error) console.debug('Presence update:', error.message);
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
    } catch (e) { console.debug(e); }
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
  visibilityHandler = null; pageHideHandler = null; focusHandler = null;
}

/* ============================================================================
   DASHBOARD CHAT LIST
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
  const clearedMap = getChatMetaMap('clearedAt');
  const lastByConversation = new Map();
  for (const msg of lastMessages) {
    if (!lastByConversation.has(msg.conversation_id)) {
      const otherId = convs.find(c => c.id === msg.conversation_id)?.user_one === me.id
        ? convs.find(c => c.id === msg.conversation_id)?.user_two
        : convs.find(c => c.id === msg.conversation_id)?.user_one;
      const clearedCutoff = clearedMap[otherId];
      if (!clearedCutoff || new Date(msg.created_at) > new Date(clearedCutoff)) {
        lastByConversation.set(msg.conversation_id, msg);
      }
    }
  }
  const convByFriend = new Map();
  convs.forEach(c => convByFriend.set(c.user_one === me.id ? c.user_two : c.user_one, c));

  const pinnedMap = getChatMetaMap('pinnedChats');
  const archivedMap = getChatMetaMap('archivedChats');
  const mutedMap = getChatMetaMap('mutedChats');

  const archivedFriends = friends.filter(f => archivedMap[f.id]);
  if (archivedFriends.length === 0) {
    showArchivedChats = false;
  }

  const visibleFriends = showArchivedChats ? archivedFriends : friends.filter(f => !archivedMap[f.id]);

  if (archivedFriends.length > 0) {
    $('archived-banner').classList.remove('hidden');
    $('archived-banner').innerHTML = `
      <button type="button" id="toggle-archived-view" class="archived-btn">
        <span>${showArchivedChats ? '‹ Kembali ke Semua Chat' : `Diarsipkan (${archivedFriends.length})`}</span>
        <span class="muted tiny">${showArchivedChats ? 'Lihat chat utama' : 'Ketuk untuk buka'}</span>
      </button>
    `;
    $('toggle-archived-view').addEventListener('click', () => {
      showArchivedChats = !showArchivedChats;
      renderChatList();
    });
  } else {
    $('archived-banner').classList.add('hidden');
  }

  const ordered = [...visibleFriends].sort((a, b) => {
    const pinA = pinnedMap[a.id] ? 1 : 0;
    const pinB = pinnedMap[b.id] ? 1 : 0;
    if (pinA !== pinB) return pinB - pinA;
    const ca = convByFriend.get(a.id), cb = convByFriend.get(b.id);
    return new Date(cb?.updated_at || 0) - new Date(ca?.updated_at || 0) || a.display_name.localeCompare(b.display_name);
  });

  if (!ordered.length) {
    list.innerHTML = `<div class="empty-state"><strong>Tidak ada chat di bagian ini</strong></div>`;
    return;
  }

  list.innerHTML = ordered.map((friend) => {
    const conversation = convByFriend.get(friend.id);
    const last = conversation ? lastByConversation.get(conversation.id) : null;
    const preview = blockedIds.has(friend.id) ? 'Pengguna diblokir' : (last ? formatPreview(last) : 'Mulai percakapan');
    const isPinned = Boolean(pinnedMap[friend.id]);
    const isMuted = Boolean(mutedMap[friend.id]);
    const showGreenDot = friend.is_online && !blockedIds.has(friend.id) && canSharePresenceWith(friend.id, 'online');
    return `<button class="chat-row" data-friend-id="${friend.id}">
      ${avatarMarkup(friend)}${showGreenDot ? '<span class="online-dot"></span>' : ''}
      <span class="chat-info">
        <span class="chat-name-row">
          <strong>${escapeHtml(friend.display_name)} ${isPinned ? '<span class="chat-badge">PIN</span>' : ''} ${isMuted ? '<span class="chat-badge">MUTE</span>' : ''}</strong>
          <small class="chat-time">${last ? timeLabel(last.created_at) : ''}</small>
        </span>
        <span class="chat-preview">${escapeHtml(preview)}</span>
      </span>
    </button>`;
  }).join('');

  list.querySelectorAll('[data-friend-id]').forEach(btn => {
    const fid = btn.dataset.friendId;
    let pressTimer = null;
    let longPressed = false;

    btn.addEventListener('pointerdown', () => {
      longPressed = false;
      pressTimer = setTimeout(() => {
        longPressed = true;
        openChatRowMenu(fid);
      }, 480);
    });
    ['pointerup', 'pointerleave', 'pointercancel', 'touchmove'].forEach(evt => {
      btn.addEventListener(evt, () => clearTimeout(pressTimer), { passive: true });
    });
    btn.addEventListener('contextmenu', e => {
      e.preventDefault();
      openChatRowMenu(fid);
    });
    btn.addEventListener('click', () => {
      if (longPressed) return;
      openChat(fid);
    });
  });
}

function openChatRowMenu(friendId) {
  const friend = friends.find(f => f.id === friendId);
  if (!friend) return;
  const isPinned = Boolean(getChatMetaMap('pinnedChats')[friendId]);
  const isArchived = Boolean(getChatMetaMap('archivedChats')[friendId]);
  const isMuted = Boolean(getChatMetaMap('mutedChats')[friendId]);

  openModal(friend.display_name, `
    <div class="modal-form">
      <button id="row-act-pin" class="btn secondary">${isPinned ? 'Lepas sematan (Unpin)' : 'Sematkan chat (Pin)'}</button>
      <button id="row-act-archive" class="btn secondary">${isArchived ? 'Keluarkan dari arsip (Unarchive)' : 'Arsipkan chat'}</button>
      <button id="row-act-mute" class="btn secondary">${isMuted ? 'Bunyikan notifikasi' : 'Bisukan chat (Mute)'}</button>
      <button id="row-act-remove" class="btn danger">Hapus teman</button>
    </div>
  `);

  $('row-act-pin').addEventListener('click', () => {
    setChatMetaFlag('pinnedChats', friendId, !isPinned);
    closeModal();
    renderChatList();
    toast(!isPinned ? 'Chat disematkan.' : 'Sematan dilepas.');
  });
  $('row-act-archive').addEventListener('click', () => {
    setChatMetaFlag('archivedChats', friendId, !isArchived);
    if (isArchived) {
      const remainingArchived = friends.filter(f => getChatMetaMap('archivedChats')[f.id]);
      if (remainingArchived.length === 0) {
        showArchivedChats = false;
      }
    }
    closeModal();
    renderChatList();
    toast(!isArchived ? 'Chat diarsipkan.' : 'Chat dikeluarkan dari arsip.');
  });
  $('row-act-mute').addEventListener('click', () => {
    setChatMetaFlag('mutedChats', friendId, !isMuted);
    closeModal();
    renderChatList();
    toast(!isMuted ? 'Notifikasi chat dibisukan.' : 'Notifikasi chat aktif.');
  });
  $('row-act-remove').addEventListener('click', async () => {
    if (!confirm(`Hapus ${friend.display_name} dari teman?`)) return;
    const { error } = await supabase.rpc('remove_friend', { other_user: friendId });
    if (error) toast(error.message, 'error');
    else {
      closeModal();
      await refreshFriends();
      await renderChatList();
      toast('Teman dihapus.');
    }
  });
}

/* ============================================================================
   JUMP KE PESAN / BUKA STATUS YANG DI-REPLY
   ============================================================================ */
function jumpToMessage(targetMessageId, statusOwnerId = null, statusId = '', statusIndex = -1, statusSnippet = '') {
  if (targetMessageId) {
    const row = document.querySelector(`.message-row[data-message-id="${targetMessageId}"]`);
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const bubble = row.querySelector('.message-bubble');
      if (bubble) {
        bubble.classList.remove('jumped');
        void bubble.offsetWidth;
        bubble.classList.add('jumped');
      }
      return;
    }
  }
  const ownerId = statusOwnerId || currentChat?.id;
  if (ownerId) {
    openUserStatuses(ownerId, statusId, statusIndex, statusSnippet).catch(() => {
      toast('Status sudah berakhir atau dihapus.');
    });
  }
}

/* ============================================================================
   RUANG CHAT + PISAH TOMBOL GALERI & FILE
   ============================================================================ */
function setupSplitAttachButtons() {
  const attachBtn = $('attach-button');
  if (!attachBtn || $('file-attach-button')) return;

  attachBtn.innerHTML = SVG_GALLERY;
  attachBtn.title = 'Kirim Foto / Video dari Galeri';
  attachBtn.setAttribute('aria-label', 'Galeri');

  let galleryInput = $('gallery-input');
  if (!galleryInput) {
    galleryInput = document.createElement('input');
    galleryInput.id = 'gallery-input';
    galleryInput.type = 'file';
    galleryInput.accept = 'image/*,video/*';
    galleryInput.hidden = true;
    document.body.appendChild(galleryInput);
  }

  let fileInput = $('file-input');
  if (!fileInput) {
    fileInput = document.createElement('input');
    fileInput.id = 'file-input';
    fileInput.type = 'file';
    fileInput.accept = '.apk,.zip,.rar,.7z,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.json,.js,.html,.css,.mp3,.m4a,.ogg,.wav,.opus,.aac,.flac,audio/*,application/octet-stream,application/vnd.android.package-archive,application/pdf,application/zip';
    fileInput.hidden = true;
    document.body.appendChild(fileInput);
  }

  const fileBtn = document.createElement('button');
  fileBtn.type = 'button';
  fileBtn.id = 'file-attach-button';
  fileBtn.className = attachBtn.className;
  fileBtn.innerHTML = SVG_CLIP;
  fileBtn.title = 'Kirim Berkas, APK, Dokumen, atau Audio';
  fileBtn.setAttribute('aria-label', 'Berkas');
  attachBtn.insertAdjacentElement('afterend', fileBtn);

  attachBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    galleryInput.click();
  }, true);

  fileBtn.addEventListener('click', (e) => {
    e.preventDefault();
    fileInput.click();
  });

  galleryInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) showMediaCaptionDialog(file);
    e.target.value = '';
  });

  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const detected = detectMediaKindAndMime(file);
    const uploadKind = detected.kind === 'audio' ? 'audio' : 'file';
    try {
      toast('Mengunggah berkas…');
      await uploadChatFile(file, uploadKind);
      toast(uploadKind === 'audio' ? 'Audio terkirim.' : 'Berkas terkirim.', 'success');
    } catch (err) {
      toast(err.message || 'Gagal mengirim berkas.', 'error');
    }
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
    closeStickerDrawer();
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
      .on('postgres_changes', { event:'*', schema:'public', table:'message_reactions' }, () => renderMessages(false, true))
      .subscribe();

    if (typingChannel) await supabase.removeChannel(typingChannel);
    typingChannel = supabase.channel(`typing:${conversationId}`, { config:{ private:true, broadcast:{ self:false } } })
      .on('broadcast', { event:'typing' }, payload => {
        if (payload.payload?.user_id !== me.id) {
          $('typing-indicator').classList.remove('hidden');
          clearTimeout(typingHideTimer);
          typingHideTimer = setTimeout(() => $('typing-indicator').classList.add('hidden'), 1800);
        }
      })
      .subscribe();

    history.pushState({ screen: 'chat', friendId }, '');
    showScreen('chat');
    setTimeout(() => scrollMessagesToBottom(false), 60);
  } catch (error) { toast(error.message || 'Gagal membuka chat.', 'error'); }
}

async function leaveChatScreen() {
  closeStickerDrawer();
  if (recorder && recorder.state === 'recording') { recordingCanceled = true; recorder.stop(); }
  if (messageChannel) await supabase.removeChannel(messageChannel); messageChannel = null;
  if (typingChannel) await supabase.removeChannel(typingChannel); typingChannel = null;
  currentChat = null;
  currentConversationId = null;
  lastRenderedSignature = '';
  inChatSearchQuery = '';
  $('in-chat-search-bar').classList.add('hidden');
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
  if (error) { console.warn(error); return null; }
  return data.signedUrl;
}

function renderMessages(scrollToBottom = true, preservePosition = false) {
  renderQueueChain = renderQueueChain
    .then(() => renderMessagesImpl(scrollToBottom, preservePosition))
    .catch((err) => console.debug('renderMessages:', err));
  return renderQueueChain;
}

async function renderMessagesImpl(scrollToBottom = true, preservePosition = false) {
  if (!currentConversationId || !currentChat) return;
  const node = $('chat-message-list');
  const prevConvId = currentConversationId;

  let serverRows = [];
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('id,conversation_id,sender_id,kind,body,caption,media_path,reply_to,edited_at,read_at,deleted_at,created_at')
      .eq('conversation_id', prevConvId)
      .order('created_at', { ascending:true })
      .limit(300);
    if (!error && Array.isArray(data)) {
      serverRows = data;
    }
  } catch {}

  if (currentConversationId !== prevConvId || !currentChat) return;

  const pendingForConv = pendingMessages.filter(p => p.conversation_id === prevConvId);
  const combinedRows = [...serverRows, ...pendingForConv].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  );

  const clearedCutoff = getChatMetaMap('clearedAt')[currentChat.id];
  let filtered = combinedRows.filter(m => !clearedCutoff || new Date(m.created_at) > new Date(clearedCutoff));
  if (inChatSearchQuery) {
    const q = inChatSearchQuery.toLowerCase();
    filtered = filtered.filter(m => !m.deleted_at && ((m.body || '').toLowerCase().includes(q) || (m.caption || '').toLowerCase().includes(q)));
  }

  const unreadIds = filtered
    .filter(m => !m._pending && m.sender_id !== me.id && !m.read_at && !m.deleted_at)
    .map(m => m.id);
  if (unreadIds.length) {
    supabase.from('messages').update({ read_at:new Date().toISOString() }).in('id', unreadIds).then(() => {});
  }

  const messageIds = filtered.filter(m => !m._pending).map(m => m.id);
  let reactions = [];
  if (messageIds.length) {
    const result = await supabase.from('message_reactions').select('id,message_id,user_id,emoji').in('message_id', messageIds);
    reactions = result.data || [];
  }

  if (currentConversationId !== prevConvId || !currentChat) return;

  const nextSignature = JSON.stringify({
    q: inChatSearchQuery,
    msgs: filtered.map(m => [m.id, m._pending ? 1 : 0, m.body, m.caption, m.edited_at, m.read_at, m.deleted_at]),
    rx: reactions.map(r => [r.id, r.message_id, r.emoji])
  });

  if (!scrollToBottom && nextSignature === lastRenderedSignature) {
    currentMessages = filtered;
    return;
  }

  const byId = new Map(filtered.map(m => [m.id, m]));
  const mediaUrls = new Map();
  for (const msg of filtered) {
    if (msg._localPreviewUrl) {
      mediaUrls.set(msg.id, msg._localPreviewUrl);
      continue;
    }
    if (msg.media_path && !msg.deleted_at) {
      const bucket = msg.kind === 'sticker' ? 'stickers' : 'chat-media';
      const url = bucket === 'stickers'
        ? supabase.storage.from(bucket).getPublicUrl(msg.media_path).data.publicUrl
        : await getSignedMedia(msg.media_path, bucket);
      mediaUrls.set(msg.id, url);
    }
  }

  if (currentConversationId !== prevConvId || !currentChat) return;

  const prevLastServerId = currentMessages.filter(m => !m._pending).slice(-1)[0]?.id || '';
  const nextLastServerId = filtered.filter(m => !m._pending).slice(-1)[0]?.id || '';
  const hasNewIncomingMessage = Boolean(nextLastServerId && nextLastServerId !== prevLastServerId);
  const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
  const wasAtBottom = distanceFromBottom < 120;

  currentMessages = filtered;
  lastRenderedSignature = nextSignature;

  const reactionMap = new Map();
  reactions.forEach(r => {
    const list = reactionMap.get(r.message_id) || [];
    list.push(r);
    reactionMap.set(r.message_id, list);
  });

  node.innerHTML = `<div class="message-date-pill">${inChatSearchQuery ? `Hasil pencarian: "${escapeHtml(inChatSearchQuery)}"` : 'Percakapan pribadi'}</div>` + currentMessages.map(msg => {
    const mine = msg.sender_id === me.id;
    if (msg.deleted_at) {
      return `<article class="message-row ${mine?'mine':''}" data-message-id="${msg.id}"><div class="message-bubble"><span class="message-body"><i>Pesan ini dihapus</i></span></div></article>`;
    }

    const reply = msg.reply_to ? byId.get(msg.reply_to) : null;
    const replyText = reply ? (reply.deleted_at ? 'Pesan dihapus' : (reply.body || reply.caption || (reply.kind === 'image' ? 'Foto' : reply.kind === 'audio' ? 'Voice note' : 'Lampiran'))) : '';
    const url = mediaUrls.get(msg.id);
    const rawFileName = msg.media_path ? msg.media_path.split('/').pop().replace(/^[0-9a-f-]{36}-/, '') : 'berkas';

    let mediaHtml = '';
    if (url && msg.kind === 'image') {
      mediaHtml = `<div class="message-media-wrap" data-open-media="${msg.id}"><img class="message-media" src="${escapeHtml(url)}" alt="Foto" loading="lazy"></div>`;
    } else if (url && msg.kind === 'video') {
      mediaHtml = `<div class="message-media-wrap" data-open-media="${msg.id}"><video class="message-media" preload="metadata" playsinline muted src="${escapeHtml(url)}"></video><div class="video-play-badge">▶</div></div>`;
    } else if (url && msg.kind === 'audio') {
      mediaHtml = `<div class="audio-card"><audio class="message-audio" controls preload="metadata" src="${escapeHtml(url)}"></audio><a class="media-dl-link" href="${escapeHtml(url)}" download="${escapeHtml(rawFileName)}">Simpan audio</a></div>`;
    } else if (url && msg.kind === 'sticker') {
      mediaHtml = `<img class="message-sticker" src="${escapeHtml(url)}" alt="Stiker">`;
    } else if (url && msg.kind === 'file') {
      mediaHtml = `<div class="message-file-box"><span class="message-file-link">${escapeHtml(rawFileName)}</span><a class="media-dl-link" href="${escapeHtml(url)}" download="${escapeHtml(rawFileName)}">Unduh</a></div>`;
    }

    let body = '';
    if (msg.kind === 'text') {
      const parsedStatus = parseStatusReply(msg.body);
      if (parsedStatus) {
        const targetOwnerId = mine ? currentChat.id : me.id;
        body = `<div class="message-status-quote" style="cursor:pointer" data-jump-status-owner="${escapeHtml(targetOwnerId)}" data-jump-status-id="${escapeHtml(parsedStatus.statusId)}" data-jump-status-idx="${parsedStatus.statusIndex}" data-jump-status-snippet="${escapeHtml(parsedStatus.snippet)}"><strong>Balasan Status · Lihat Status</strong><span>${escapeHtml(parsedStatus.snippet)}</span></div><div class="message-body">${escapeHtml(parsedStatus.text)}</div>`;
      } else {
        body = `<div class="message-body">${escapeHtml(msg.body)}</div>`;
      }
    }
    const caption = msg.caption ? `<div class="message-caption">${escapeHtml(msg.caption)}</div>` : '';

    const grouped = new Map();
    (reactionMap.get(msg.id) || []).forEach(r => {
      const item = grouped.get(r.emoji) || { count:0, mine:false };
      item.count++;
      if (r.user_id === me.id) item.mine = true;
      grouped.set(r.emoji, item);
    });
    const reactionHtml = grouped.size ? `<div class="reaction-line">${[...grouped].map(([emoji, v]) => `<button class="reaction-chip" data-react-message="${msg.id}" data-react-emoji="${escapeHtml(emoji)}">${escapeHtml(emoji)} ${v.count}</button>`).join('')}</div>` : '';

    const statusIcon = mine
      ? (msg._pending ? `<span title="Menunggu jaringan…">${SVG_CLOCK}</span>` : `<span>${msg.read_at ? '✓✓' : '✓'}</span>`)
      : '';

    return `<article class="message-row ${mine?'mine':''}" data-message-id="${msg.id}" data-mine="${mine}">
      <div class="message-bubble" style="${msg._pending ? 'opacity:0.88' : ''}">
        ${reply ? `<div class="message-reply-ref" data-jump-message="${escapeHtml(reply.id)}"><strong>${reply.sender_id === me.id ? 'You' : escapeHtml(currentChat.display_name)}</strong><span>${escapeHtml(replyText.slice(0, 100))}</span></div>` : ''}
        ${mediaHtml}${body}${caption}
        <div class="message-meta">${msg.edited_at ? '<span class="message-edited">diedit</span>' : ''}<span>${timeLabel(msg.created_at)}</span>${statusIcon}</div>
      </div>
      ${reactionHtml}
    </article>`;
  }).join('');

  node.querySelectorAll('[data-jump-message]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      jumpToMessage(el.dataset.jumpMessage);
    });
  });

  node.querySelectorAll('[data-jump-status-owner]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(el.dataset.jumpStatusIdx);
      jumpToMessage(
        null,
        el.dataset.jumpStatusOwner,
        el.dataset.jumpStatusId || '',
        Number.isFinite(idx) ? idx : -1,
        el.dataset.jumpStatusSnippet || ''
      );
    });
  });

  node.querySelectorAll('[data-react-message]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleReaction(btn.dataset.reactMessage, btn.dataset.reactEmoji);
    });
  });

  node.querySelectorAll('[data-open-media]').forEach(el => {
    el.addEventListener('click', () => {
      const msg = currentMessages.find(m => m.id === el.dataset.openMedia);
      const url = mediaUrls.get(msg?.id);
      if (msg && url) openMediaLightbox(msg, url);
    });
  });

  const shouldStickBottom = scrollToBottom || (wasAtBottom && hasNewIncomingMessage);
  if (shouldStickBottom) {
    node.scrollTop = node.scrollHeight;
  } else if (preservePosition) {
    node.scrollTop = Math.max(0, node.scrollHeight - node.clientHeight - distanceFromBottom);
  }

  node.querySelectorAll('img, video').forEach(mediaEl => {
    const syncAfterLoad = () => {
      if (shouldStickBottom) {
        node.scrollTop = node.scrollHeight;
      } else if (preservePosition) {
        node.scrollTop = Math.max(0, node.scrollHeight - node.clientHeight - distanceFromBottom);
      }
    };
    if (mediaEl.tagName === 'IMG' && !mediaEl.complete) {
      mediaEl.addEventListener('load', syncAfterLoad, { once: true });
    } else if (mediaEl.tagName === 'VIDEO') {
      mediaEl.addEventListener('loadedmetadata', syncAfterLoad, { once: true });
    }
  });
}

/* ============================================================================
   LIGHTBOX MEDIA
   ============================================================================ */
function openMediaLightbox(msg, url) {
  const rawName = msg.media_path ? msg.media_path.split('/').pop().replace(/^[0-9a-f-]{36}-/, '') : `putxz-${Date.now()}`;
  $('lightbox-title').textContent = msg.kind === 'video' ? 'Video' : 'Foto';
  $('lightbox-subtitle').textContent = dateTimeLabel(msg.created_at);

  const dlBtn = $('lightbox-download');
  dlBtn.classList.remove('hidden');
  dlBtn.href = url;
  dlBtn.download = rawName;

  const stage = $('lightbox-stage');
  if (msg.kind === 'video') {
    stage.innerHTML = `<video src="${escapeHtml(url)}" controls autoplay playsinline></video>`;
  } else {
    stage.innerHTML = `<img src="${escapeHtml(url)}" alt="Media">`;
  }

  const cap = $('lightbox-caption');
  const captionText = String(msg.caption || '').trim();
  if (captionText) {
    cap.textContent = captionText;
    cap.classList.remove('hidden');
  } else {
    cap.classList.add('hidden');
  }

  $('media-lightbox').classList.remove('hidden');
  history.pushState({ screen: 'lightbox' }, '');
}

function closeLightbox() {
  const stage = $('lightbox-stage');
  const vid = stage.querySelector('video');
  if (vid) { try { vid.pause(); vid.src = ''; } catch {} }
  stage.innerHTML = '';
  $('media-lightbox').classList.add('hidden');
}

function setReply(messageId) {
  const msg = currentMessages.find(m => m.id === messageId);
  if (!msg) return;
  replyTarget = msg;
  const text = msg.body || msg.caption || ({ image:'Foto', video:'Video', audio:'Voice note', file:'Berkas', sticker:'Stiker' }[msg.kind] || 'Pesan');
  $('reply-text').textContent = text.slice(0, 120);
  $('reply-bar').classList.remove('hidden');
  $('message-input').focus();
}

/* ============================================================================
   OPTIMISTIC SEND & ANTREAN PESAN
   ============================================================================ */
async function flushPendingMessages() {
  if (pendingFlushRunning || !pendingMessages.length || !supabase) return;
  pendingFlushRunning = true;
  try {
    while (pendingMessages.length > 0) {
      const item = pendingMessages[0];
      const payload = {
        conversation_id: item.conversation_id,
        sender_id: item.sender_id,
        kind: item.kind,
        body: item.body,
        caption: item.caption,
        media_path: item.media_path,
        reply_to: item.reply_to
      };
      const { error } = await supabase.from('messages').insert(payload);
      if (error) {
        break;
      }
      pendingMessages.shift();
      if (currentConversationId === item.conversation_id) {
        await renderMessages(false, true);
      }
      renderChatList().catch(() => {});
    }
  } finally {
    pendingFlushRunning = false;
  }
}

window.addEventListener('online', () => {
  flushPendingMessages().catch(() => {});
});

async function sendMessage({ body = '', kind = 'text', caption = '', media_path = null, reply_to = null, keepKeyboard = false }) {
  if (!currentConversationId) throw new Error('Buka chat terlebih dahulu.');
  if (currentChat && blockedIds.has(currentChat.id)) throw new Error('Buka blokir teman ini dulu untuk mengirim pesan.');

  const tempId = `pending-${crypto.randomUUID()}`;
  const optimisticRow = {
    id: tempId,
    _pending: true,
    conversation_id: currentConversationId,
    sender_id: me.id,
    kind,
    body,
    caption,
    media_path,
    reply_to,
    created_at: new Date().toISOString(),
    read_at: null,
    deleted_at: null
  };

  if (kind === 'text') {
    $('message-input').value = '';
    $('message-input').style.height = '40px';
  }
  replyTarget = null;
  $('reply-bar').classList.add('hidden');
  if (kind === 'text' || keepKeyboard) {
    requestAnimationFrame(() => $('message-input')?.focus({ preventScroll: true }));
  }

  pendingMessages.push(optimisticRow);
  await renderMessages(true, false);

  flushPendingMessages().catch(() => {});
}

async function sendTypingSignal() {
  if (!typingChannel || !currentConversationId) return;
  const now = Date.now(); if (now - lastTypingAt < 1000) return; lastTypingAt = now;
  try { await typingChannel.send({ type:'broadcast', event:'typing', payload:{ user_id:me.id } }); } catch {}
}

async function uploadChatFile(file, forcedKind = null, caption = '') {
  if (!file) return;
  if (file.size > 50 * 1024 * 1024) throw new Error('Ukuran file maksimal 50 MB.');
  const detected = detectMediaKindAndMime(file);
  const kind = forcedKind || detected.kind;
  const safeName = (file.name || `media-${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  const path = `${currentConversationId}/${me.id}/${crypto.randomUUID()}-${safeName}`;
  const { error } = await supabase.storage.from('chat-media').upload(path, file, {
    contentType: detected.contentType,
    upsert: false
  });
  if (error) throw new Error(`Gagal unggah (${error.message})`);
  await sendMessage({
    kind,
    caption,
    media_path: path,
    reply_to: replyTarget?.id || null
  });
}

function showMediaCaptionDialog(file) {
  const detected = detectMediaKindAndMime(file);
  if (!['image', 'video'].includes(detected.kind)) {
    uploadChatFile(file, 'file').then(() => toast('Berkas terkirim.', 'success')).catch(err => toast(err.message, 'error'));
    return;
  }
  const previewUrl = URL.createObjectURL(file);
  const preview = detected.kind === 'image'
    ? `<img class="media-preview" src="${previewUrl}" alt="Preview">`
    : `<video class="media-preview" src="${previewUrl}" controls playsinline muted></video>`;

  openModal('Kirim media', `
    <div class="modal-form">
      ${preview}
      <label>Caption<textarea id="media-caption" class="field-textarea" maxlength="1000" placeholder="Tambahkan caption..."></textarea></label>
      <div class="modal-actions">
        <button class="btn secondary" data-close-modal>Batal</button>
        <button id="send-media-confirm" class="btn primary">Kirim</button>
      </div>
    </div>
  `);

  $('send-media-confirm').addEventListener('click', async e => {
    const button = e.currentTarget; setBusy(button, true, 'Mengirim…');
    try {
      await uploadChatFile(file, detected.kind, $('media-caption').value.trim());
      URL.revokeObjectURL(previewUrl);
      closeModal();
      toast('Media terkirim.', 'success');
    } catch (err) {
      toast(err.message, 'error');
      setBusy(button, false);
    }
  });
}

/* ============================================================================
   MENU TITIK TIGA POJOK KANAN ATAS DI CHAT
   ============================================================================ */
function openInChatMenu() {
  if (!currentChat) return;
  const isBlocked = blockedIds.has(currentChat.id);
  const isMuted = Boolean(getChatMetaMap('mutedChats')[currentChat.id]);

  openModal('Opsi Chat', `
    <div class="modal-form">
      <button id="opt-chat-profile" class="btn secondary">Lihat profil & media bersama</button>
      <button id="opt-chat-search" class="btn secondary">Cari pesan di chat</button>
      <button id="opt-chat-mute" class="btn secondary">${isMuted ? 'Bunyikan notifikasi' : 'Bisukan notifikasi'}</button>
      <button id="opt-chat-clear" class="btn secondary">Bersihkan chat (untuk saya)</button>
      <button id="opt-chat-block" class="btn danger">${isBlocked ? 'Buka blokir pengguna' : 'Blokir pengguna'}</button>
      <button id="opt-chat-remove" class="btn danger">Hapus teman</button>
    </div>
  `);

  $('opt-chat-profile').addEventListener('click', async () => {
    closeModal();
    const { data } = await supabase.rpc('search_users', { search_text: currentChat.username });
    const person = (data || []).find(p => p.id === currentChat.id) || { ...currentChat, friend_state: 'friend' };
    showPublicProfile(person);
  });
  $('opt-chat-search').addEventListener('click', () => {
    closeModal();
    $('in-chat-search-bar').classList.remove('hidden');
    $('in-chat-search-input').focus();
  });
  $('opt-chat-mute').addEventListener('click', () => {
    setChatMetaFlag('mutedChats', currentChat.id, !isMuted);
    closeModal();
    toast(!isMuted ? 'Notifikasi chat dibisukan.' : 'Notifikasi chat aktif.');
  });
  $('opt-chat-clear').addEventListener('click', () => {
    if (!confirm('Bersihkan semua riwayat chat di layar kamu? (Pesan di HP lawan tidak terhapus)')) return;
    setChatMetaFlag('clearedAt', currentChat.id, new Date().toISOString());
    closeModal();
    renderMessages(true, false);
    renderChatList();
    toast('Chat dibersihkan untuk kamu.');
  });
  $('opt-chat-block').addEventListener('click', async () => {
    closeModal();
    await toggleBlockUser(currentChat.id, currentChat.display_name);
  });
  $('opt-chat-remove').addEventListener('click', async () => {
    if (!confirm(`Hapus ${currentChat.display_name} dari teman?`)) return;
    const { error } = await supabase.rpc('remove_friend', { other_user: currentChat.id });
    if (error) toast(error.message, 'error');
    else { closeModal(); await leaveChatScreen(); toast('Teman dihapus.'); }
  });
}

async function toggleBlockUser(userId, displayName) {
  const isBlocked = blockedIds.has(userId);
  if (isBlocked) {
    const { error } = await supabase.from('blocked_users').delete().eq('blocker_id', me.id).eq('blocked_id', userId);
    if (error) return toast(error.message, 'error');
    blockedIds.delete(userId);
    toast(`${displayName} tidak lagi diblokir.`, 'success');
  } else {
    if (!confirm(`Blokir ${displayName}? Kalian tidak akan bisa saling mengirim pesan atau menelepon.`)) return;
    const { error } = await supabase.from('blocked_users').insert({ blocker_id: me.id, blocked_id: userId });
    if (error) return toast(error.message, 'error');
    blockedIds.add(userId);
    toast(`${displayName} telah diblokir.`);
  }
  if (currentChat?.id === userId) {
    $('chat-presence').textContent = formatFriendPresenceText(currentChat);
  }
  renderChatList();
}

/* ============================================================================
   PROFIL PENGGUNA + MEDIA, BERKAS & AUDIO
   ============================================================================ */
function openFindFriends() {
  openModal('Cari teman', `<div class="modal-form"><label>Username atau nama<input id="friend-search-modal" class="field-input" placeholder="Cari @username..."></label><div id="friend-search-modal-results" class="search-results"></div><p class="modal-help">Profil bisa dilihat publik. Chat, status, dan panggilan hanya tersedia setelah permintaan teman diterima.</p></div>`);
  const input = $('friend-search-modal'); let timer;
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => searchUsers(input.value, $('friend-search-modal-results')), 250); });
  input.focus();
}
async function searchUsers(query, target) {
  if (!target) return;
  const clean = query.trim().replace(/^@/, '');
  if (clean.length < 2) { target.innerHTML = '<p class="modal-help">Ketik minimal 2 karakter untuk mencari pengguna.</p>'; return; }
  const { data, error } = await supabase.rpc('search_users', { search_text: clean });
  if (error) { target.innerHTML = `<p class="modal-help">${escapeHtml(error.message)}</p>`; return; }
  if (!data?.length) { target.innerHTML = '<p class="modal-help">Akun tidak ditemukan.</p>'; return; }
  target.innerHTML = data.map(u => `<div class="search-result">${avatarMarkup(u)}<div class="search-result-main"><strong>${escapeHtml(u.display_name)}</strong><small>@${escapeHtml(u.username)}</small></div><button class="btn secondary small" data-profile-id="${u.id}">Lihat</button></div>`).join('');
  target.querySelectorAll('[data-profile-id]').forEach(btn => btn.addEventListener('click', () => showPublicProfile(data.find(u => u.id === btn.dataset.profileId))));
}

async function showPublicProfile(person) {
  if (!person) return;
  const isBlocked = blockedIds.has(person.id);
  let action = '';
  if (person.friend_state === 'none') action = `<button id="profile-add-friend" class="btn primary">＋ Tambah teman</button>`;
  if (person.friend_state === 'outgoing') action = '<button class="btn secondary" disabled>Permintaan terkirim</button>';
  if (person.friend_state === 'incoming') action = `<button id="profile-add-friend" class="btn primary">Add back</button>`;
  if (person.friend_state === 'friend') {
    action = `
      <button id="profile-open-chat" class="btn primary">Chat</button>
      <button id="profile-block-user" class="btn danger">${isBlocked ? 'Buka Blokir' : 'Blokir'}</button>
      <button id="profile-remove-friend" class="btn secondary">Hapus teman</button>
    `;
  }
  const presence = person.friend_state === 'friend'
    ? (formatFriendPresenceText(person) || 'Status aktivitas disembunyikan')
    : 'Status aktivitas hanya terlihat oleh teman';

  openModal('Profil', `
    <div class="profile-modal">
      ${avatarMarkup(person)}
      <h3>${escapeHtml(person.display_name)}</h3>
      <p>@${escapeHtml(person.username)}</p>
      <p>${escapeHtml(person.bio || 'Belum ada bio.')}</p>
      <p>${escapeHtml(presence)}</p>
      <div class="profile-actions">${action}</div>
      ${person.friend_state === 'friend' ? `
        <div class="shared-tabs">
          <button type="button" class="shared-tab active" data-shared-tab="media">Media</button>
          <button type="button" class="shared-tab" data-shared-tab="file">Berkas</button>
          <button type="button" class="shared-tab" data-shared-tab="audio">Audio</button>
        </div>
        <div id="shared-media-container"><div class="loading-state">Memuat riwayat media…</div></div>
      ` : ''}
    </div>
  `);

  $('profile-add-friend')?.addEventListener('click', async () => { try { const { data, error } = await supabase.rpc('request_friend', { target_user: person.id }); if (error) throw error; toast(data === 'accepted' ? 'Sekarang kalian berteman!' : 'Permintaan teman terkirim.', 'success'); closeModal(); await refreshFriends(); await loadFriendRequests(); } catch (e) { toast(e.message, 'error'); } });
  $('profile-open-chat')?.addEventListener('click', () => { closeModal(); openChat(person.id); });
  $('profile-block-user')?.addEventListener('click', async () => { await toggleBlockUser(person.id, person.display_name); closeModal(); });
  $('profile-remove-friend')?.addEventListener('click', async () => { if (!confirm(`Hapus ${person.display_name} dari teman?`)) return; const { error } = await supabase.rpc('remove_friend', { other_user: person.id }); if (error) toast(error.message, 'error'); else { toast('Teman dihapus.'); closeModal(); await refreshFriends(); await renderChatList(); } });

  if (person.friend_state === 'friend') {
    await loadSharedProfileMedia(person.id);
  }
}

async function loadSharedProfileMedia(friendId) {
  const container = $('shared-media-container');
  if (!container) return;
  try {
    const { data: convId } = await supabase.rpc('get_or_create_conversation', { other_user: friendId });
    if (!convId) { container.innerHTML = '<p class="modal-help">Belum ada media.</p>'; return; }

    const { data: rows } = await supabase
      .from('messages')
      .select('id,kind,media_path,caption,created_at,deleted_at')
      .eq('conversation_id', convId)
      .is('deleted_at', null)
      .in('kind', ['image', 'video', 'file', 'audio'])
      .order('created_at', { ascending: false })
      .limit(100);

    const items = [];
    for (const r of (rows || [])) {
      if (!r.media_path) continue;
      const url = await getSignedMedia(r.media_path, 'chat-media');
      if (url) items.push({ ...r, url, fileName: r.media_path.split('/').pop().replace(/^[0-9a-f-]{36}-/, '') });
    }

    const renderTab = (tab) => {
      document.querySelectorAll('[data-shared-tab]').forEach(b => b.classList.toggle('active', b.dataset.sharedTab === tab));
      if (tab === 'media') {
        const list = items.filter(i => i.kind === 'image' || i.kind === 'video');
        if (!list.length) { container.innerHTML = '<p class="modal-help" style="padding:14px 0">Belum ada foto atau video.</p>'; return; }
        container.innerHTML = `<div class="shared-grid">${list.map(i => `
          <div class="shared-thumb" data-shared-open="${i.id}">
            ${i.kind === 'video' ? `<video src="${escapeHtml(i.url)}" muted preload="metadata"></video>` : `<img src="${escapeHtml(i.url)}" alt="Media" loading="lazy">`}
          </div>
        `).join('')}</div>`;
        container.querySelectorAll('[data-shared-open]').forEach(el => {
          el.addEventListener('click', () => {
            const found = list.find(x => x.id === el.dataset.sharedOpen);
            if (found) openMediaLightbox(found, found.url);
          });
        });
      } else if (tab === 'file') {
        const list = items.filter(i => i.kind === 'file');
        if (!list.length) { container.innerHTML = '<p class="modal-help" style="padding:14px 0">Belum ada berkas.</p>'; return; }
        container.innerHTML = `<div class="shared-list">${list.map(i => `
          <div class="shared-item-row">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(i.fileName)}</span>
            <a class="btn secondary small" href="${escapeHtml(i.url)}" download="${escapeHtml(i.fileName)}">Unduh</a>
          </div>
        `).join('')}</div>`;
      } else {
        const list = items.filter(i => i.kind === 'audio');
        if (!list.length) { container.innerHTML = '<p class="modal-help" style="padding:14px 0">Belum ada audio.</p>'; return; }
        container.innerHTML = `<div class="shared-list">${list.map(i => `
          <div class="shared-item-row" style="flex-direction:column;align-items:stretch">
            <small class="muted">${dateTimeLabel(i.created_at)}</small>
            <audio controls preload="metadata" src="${escapeHtml(i.url)}" style="width:100%;height:36px"></audio>
          </div>
        `).join('')}</div>`;
      }
    };

    document.querySelectorAll('[data-shared-tab]').forEach(btn => {
      btn.addEventListener('click', () => renderTab(btn.dataset.sharedTab));
    });
    renderTab('media');
  } catch (e) {
    container.innerHTML = `<p class="modal-help">${escapeHtml(e.message)}</p>`;
  }
}

async function showFriendRequests() {
  await loadFriendRequests();
  openModal('Permintaan teman', friendRequestRows.length ? friendRequestRows.map(r => `<div class="search-result">${avatarMarkup(r)}<div class="search-result-main"><strong>${escapeHtml(r.display_name)}</strong><small>@${escapeHtml(r.username)}</small></div><button class="btn primary small" data-accept-request="${r.id}">Terima</button></div>`).join('') : '<div class="empty-state"><div class="empty-icon">✦</div><strong>Belum ada permintaan</strong>Tidak ada permintaan teman baru.</div>');
  $('modal-card').querySelectorAll('[data-accept-request]').forEach(btn => btn.addEventListener('click', async () => { const { error } = await supabase.rpc('respond_friend_request', { request_id: btn.dataset.acceptRequest, accept_request: true }); if (error) toast(error.message, 'error'); else { toast('Permintaan diterima.', 'success'); await refreshFriends(); await loadFriendRequests(); await renderChatList(); showFriendRequests(); } }));
}

/* ============================================================================
   STATUS (SW)
   ============================================================================ */
async function refreshStoriesStrip() {
  const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('status_updates')
    .select('id,user_id,kind,body,media_path,background,created_at,expires_at')
    .gt('created_at', cutoffIso)
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) { console.warn(error); return; }
  const rows = data || [];
  const grouped = new Map();
  for (const s of rows) {
    const arr = grouped.get(s.user_id) || [];
    arr.push(s);
    grouped.set(s.user_id, arr);
  }
  const statusUsers = [];
  const myStatuses = grouped.get(me.id) || [];
  statusUsers.push({
    id: me.id,
    display_name: 'Status saya',
    avatar_path: profile.avatar_path,
    statuses: myStatuses,
    own: true
  });
  for (const [userId, userStatuses] of grouped) {
    if (userId === me.id || blockedIds.has(userId)) continue;
    const friend = friends.find(f => f.id === userId);
    if (friend) statusUsers.push({ ...friend, statuses: userStatuses, own: false });
  }
  const strip = $('stories-strip');
  strip.innerHTML = statusUsers.map((u) => `
    <button class="story-item ${u.own && !u.statuses.length ? 'story-own' : ''}" data-story-user="${u.id}">
      <span class="story-ring ${u.own && !u.statuses.length ? 'seen' : ''}">${avatarMarkup(u)}</span>
      <span>${escapeHtml(u.own ? 'Status saya' : u.display_name.split(' ')[0])}</span>
    </button>
  `).join('');

  strip.querySelectorAll('[data-story-user]').forEach(btn => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.storyUser;
      if (uid === me.id && !myStatuses.length) return createStatus();
      openUserStatuses(uid);
    });
  });
}

async function loadStatuses() {
  const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('status_updates')
    .select('id,user_id,kind,body,media_path,background,created_at,expires_at')
    .gt('created_at', cutoffIso)
    .order('created_at', { ascending: true });
  if (error) { $('status-list').innerHTML = `<p class="modal-help">${escapeHtml(error.message)}</p>`; return; }

  const grouped = new Map();
  for (const status of (data || [])) {
    if (status.user_id !== me.id && blockedIds.has(status.user_id)) continue;
    const who = status.user_id === me.id ? profile : friends.find(f => f.id === status.user_id);
    if (!who) continue;
    const entry = grouped.get(status.user_id) || { who, statuses: [] };
    entry.statuses.push(status);
    grouped.set(status.user_id, entry);
  }

  const cards = [];
  for (const [userId, entry] of grouped) {
    const latest = entry.statuses[entry.statuses.length - 1];
    const media = latest.media_path ? await getSignedMedia(latest.media_path, 'status-media') : null;
    cards.push(`
      <div class="status-card" style="background:${latest.kind === 'text' ? escapeHtml(latest.background || '#6c42d9') : 'var(--surface-2)'};color:${latest.kind === 'text' ? 'white' : 'var(--text)'}">
        ${entry.statuses.length > 1 ? `<span class="status-card-count">${entry.statuses.length} slide</span>` : ''}
        ${media ? (latest.kind === 'video' ? `<video src="${escapeHtml(media)}" muted playsinline preload="metadata"></video>` : `<img src="${escapeHtml(media)}" alt="Status">`) : ''}
        <strong>${escapeHtml(userId === me.id ? 'Status saya' : entry.who.display_name)}</strong>
        <small>${timeLabel(latest.created_at)} · ${entry.statuses.length} cerita</small>
        <button class="status-open" data-open-user-status="${userId}" aria-label="Lihat status"></button>
      </div>
    `);
  }

  $('status-list').innerHTML = `<button class="status-card status-own-card" id="status-create-card"><span>＋</span><strong>Buat status</strong><small>Foto atau video</small></button>` + cards.join('');
  $('status-create-card').addEventListener('click', createStatus);
  $('status-list').querySelectorAll('[data-open-user-status]').forEach(btn => {
    btn.addEventListener('click', () => openUserStatuses(btn.dataset.openUserStatus));
  });
}

async function createStatus() {
  openModal('Buat status', `<div class="modal-form"><label>Isi teks / caption<textarea id="status-body" class="field-textarea" maxlength="1000" placeholder="Apa yang sedang terjadi?"></textarea></label><label>Pilih dari Galeri (Foto / Video)<input id="status-file" class="field-input" type="file" accept="image/*,video/*"></label><label>Warna latar (untuk status teks)<select id="status-background" class="field-select"><option value="#6c42d9">Ungu</option><option value="#176c70">Teal</option><option value="#be5a77">Pink</option><option value="#24212b">Hitam</option></select></label><div class="modal-actions"><button class="btn secondary" data-close-modal>Batal</button><button id="status-publish" class="btn primary">Bagikan</button></div></div>`);
  $('status-publish').addEventListener('click', async e => {
    const btn = e.currentTarget; setBusy(btn, true, 'Mengunggah…');
    try {
      const file = $('status-file').files[0];
      const body = $('status-body').value.trim();
      if (!file && !body) throw new Error('Isi teks atau pilih foto/video dari galeri.');
      let path = null;
      let kind = 'text';
      if (file) {
        if (file.size > 50 * 1024 * 1024) throw new Error('Ukuran video/foto maksimal 50 MB.');
        const detected = detectMediaKindAndMime(file);
        if (!['image', 'video'].includes(detected.kind)) {
          throw new Error('Pilih file foto atau video dari galeri.');
        }
        kind = detected.kind;
        const safeName = (file.name || `status-${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
        path = `${me.id}/${crypto.randomUUID()}-${safeName}`;
        const { error } = await supabase.storage.from('status-media').upload(path, file, {
          contentType: detected.contentType,
          upsert: false
        });
        if (error) throw new Error(`Gagal unggah status (${error.message})`);
      }
      const { error } = await supabase.from('status_updates').insert({
        user_id: me.id,
        kind,
        body,
        media_path: path,
        background: $('status-background').value,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      });
      if (error) throw error;
      closeModal();
      toast('Status dibagikan.', 'success');
      await refreshStoriesStrip();
      await loadStatuses();
    } catch (err) {
      toast(err.message || 'Gagal membagikan status.', 'error');
      setBusy(btn, false);
    }
  });
}

async function openUserStatuses(userId, targetStatusId = '', targetStatusIndex = -1, targetSnippet = '') {
  const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('status_updates')
    .select('*')
    .eq('user_id', userId)
    .gt('created_at', cutoffIso)
    .order('created_at', { ascending: true });

  if (error || !data?.length) {
    return toast(error?.message || 'Status sudah berakhir atau tidak tersedia.', 'error');
  }
  const person = userId === me.id ? profile : friends.find(f => f.id === userId);
  if (!person) return;

  const cleanTargetId = String(targetStatusId || '').trim();
  const hasExplicitTarget = Boolean(cleanTargetId) || targetStatusIndex >= 0 || Boolean(targetSnippet);
  let startIdx = 0;

  if (cleanTargetId) {
    const exactIdx = data.findIndex(item => String(item.id).trim() === cleanTargetId);
    if (exactIdx >= 0) {
      startIdx = exactIdx;
    } else if (targetStatusIndex >= 0 && targetStatusIndex < data.length) {
      startIdx = targetStatusIndex;
    }
  } else if (targetStatusIndex >= 0 && targetStatusIndex < data.length) {
    startIdx = targetStatusIndex;
  } else if (targetSnippet) {
    const cleanSnip = targetSnippet.trim().toLowerCase();
    for (let i = data.length - 1; i >= 0; i--) {
      const label = (data[i].body || (data[i].kind === 'video' ? 'Video Status' : 'Foto Status')).trim().toLowerCase();
      if (label === cleanSnip || label.startsWith(cleanSnip) || cleanSnip.startsWith(label)) {
        startIdx = i;
        break;
      }
    }
  } else if (!hasExplicitTarget && userId !== me.id) {
    const seenSet = getSeenStatusIds();
    const firstUnseen = data.findIndex(item => !seenSet.has(item.id));
    startIdx = firstUnseen >= 0 ? firstUnseen : 0;
  }

  openWaStatusViewer(person, data, startIdx);
}

function closeWaStatusViewer() {
  if (statusViewerState?.rafId) cancelAnimationFrame(statusViewerState.rafId);
  if (statusViewerState?.videoEl) {
    try { statusViewerState.videoEl.pause(); statusViewerState.videoEl.src = ''; } catch {}
  }
  statusViewerState = null;
  $('wa-viewers-sheet').classList.add('hidden');
  $('status-viewer-overlay').classList.add('hidden');
}

async function recordStatusView(status) {
  if (!status || status.user_id === me.id) return;
  markStatusIdSeen(status.id);
  try {
    await supabase.from('status_views').upsert(
      { status_id: status.id, viewer_id: me.id, viewed_at: new Date().toISOString() },
      { onConflict: 'status_id,viewer_id' }
    );
  } catch {}
}

async function fetchStatusViewers(statusId) {
  const rpcRes = await supabase.rpc('get_status_viewers', { target_status_id: statusId });
  if (!rpcRes.error && Array.isArray(rpcRes.data)) return rpcRes.data;
  const { data, error } = await supabase
    .from('status_views')
    .select('viewer_id, viewed_at')
    .eq('status_id', statusId)
    .order('viewed_at', { ascending: false });
  if (error || !data) return [];
  return data.map(row => {
    const f = friends.find(item => item.id === row.viewer_id) || { display_name: 'Teman', username: 'user', avatar_path: null };
    return { viewer_id: row.viewer_id, display_name: f.display_name, username: f.username, avatar_path: f.avatar_path, viewed_at: row.viewed_at };
  });
}

async function openStatusViewersSheet() {
  if (!statusViewerState) return;
  statusViewerState.paused = true;
  if (statusViewerState.videoEl) statusViewerState.videoEl.pause();
  const current = statusViewerState.statuses[statusViewerState.index];
  $('wa-viewers-list').innerHTML = '<div class="loading-state">Memuat penonton…</div>';
  $('wa-viewers-sheet').classList.remove('hidden');

  const viewers = await fetchStatusViewers(current.id);
  $('wa-status-view-count').textContent = String(viewers.length);
  $('wa-viewers-title').textContent = `Dilihat oleh ${viewers.length}`;

  if (!viewers.length) {
    $('wa-viewers-list').innerHTML = '<p class="modal-help" style="text-align:center;padding:18px 0">Belum ada yang melihat status ini.</p>';
    return;
  }
  $('wa-viewers-list').innerHTML = viewers.map(v => `
    <div class="wa-viewer-row">
      ${avatarMarkup(v)}
      <div>
        <strong>${escapeHtml(v.display_name || v.username)}</strong>
        <small>${dateTimeLabel(v.viewed_at)}</small>
      </div>
    </div>
  `).join('');
}

function closeStatusViewersSheet() {
  $('wa-viewers-sheet').classList.add('hidden');
  if (statusViewerState) {
    statusViewerState.paused = false;
    statusViewerState.lastTick = performance.now();
    if (statusViewerState.videoEl) statusViewerState.videoEl.play().catch(() => {});
  }
}

async function openWaStatusViewer(person, statuses, startIndex = 0) {
  closeWaStatusViewer();
  const isOwn = person.id === me.id;
  const safeStart = Math.max(0, Math.min(startIndex, statuses.length - 1));

  statusViewerState = {
    person,
    statuses,
    index: safeStart,
    isOwn,
    paused: false,
    elapsed: 0,
    duration: 5000,
    lastTick: performance.now(),
    rafId: null,
    videoEl: null
  };

  $('wa-status-avatar').innerHTML = avatarMarkup(person).replace(/^<span class="avatar">|<\/span>$/g, '');
  $('wa-status-avatar').className = 'avatar';
  $('wa-status-name').textContent = isOwn ? 'Status saya' : person.display_name;
  $('wa-status-delete').classList.toggle('hidden', !isOwn);
  $('wa-status-own-footer').classList.toggle('hidden', !isOwn);
  $('wa-status-reply-footer').classList.toggle('hidden', isOwn);
  $('wa-status-reply-input').value = '';
  $('wa-status-reply-input').placeholder = `Balas status ${person.display_name}…`;

  $('wa-status-bars').innerHTML = statuses.map((_, i) => `
    <div class="wa-bar-track"><div class="wa-bar-fill" data-wa-bar="${i}"></div></div>
  `).join('');

  $('status-viewer-overlay').classList.remove('hidden');
  history.pushState({ screen: 'status' }, '');
  await renderWaStatusSlide(safeStart);
}

async function renderWaStatusSlide(idx) {
  if (!statusViewerState) return;
  const { statuses, isOwn } = statusViewerState;
  if (idx < 0) idx = 0;
  if (idx >= statuses.length) {
    closeWaStatusViewer();
    return;
  }

  if (statusViewerState.rafId) cancelAnimationFrame(statusViewerState.rafId);
  if (statusViewerState.videoEl) {
    try { statusViewerState.videoEl.pause(); statusViewerState.videoEl.src = ''; } catch {}
    statusViewerState.videoEl = null;
  }

  statusViewerState.index = idx;
  statusViewerState.elapsed = 0;
  statusViewerState.duration = 5000;
  statusViewerState.paused = false;

  const status = statuses[idx];
  $('wa-status-time').textContent = `${dateTimeLabel(status.created_at)} · ${idx + 1}/${statuses.length}`;

  document.querySelectorAll('[data-wa-bar]').forEach((bar, i) => {
    bar.style.width = i < idx ? '100%' : '0%';
  });

  const mediaBox = $('wa-status-media-box');
  const captionBox = $('wa-status-caption');
  mediaBox.innerHTML = '<div class="spinner"></div>';
  captionBox.classList.add('hidden');

  if (isOwn) {
    $('wa-status-view-count').textContent = '…';
    fetchStatusViewers(status.id).then(list => {
      if (statusViewerState?.statuses[statusViewerState.index]?.id === status.id) {
        $('wa-status-view-count').textContent = String(list.length);
      }
    });
  } else {
    recordStatusView(status);
  }

  const mediaUrl = status.media_path ? await getSignedMedia(status.media_path, 'status-media') : null;
  if (!statusViewerState || statusViewerState.index !== idx) return;

  if (status.kind === 'video' && mediaUrl) {
    mediaBox.innerHTML = `<video id="wa-active-video" src="${escapeHtml(mediaUrl)}" playsinline autoplay></video>`;
    const videoEl = $('wa-active-video');
    statusViewerState.videoEl = videoEl;
    if (status.body) {
      captionBox.textContent = status.body;
      captionBox.classList.remove('hidden');
    }
    videoEl.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
        statusViewerState.duration = videoEl.duration * 1000;
      }
    });
    videoEl.addEventListener('ended', () => {
      if (statusViewerState && statusViewerState.index === idx) {
        renderWaStatusSlide(idx + 1);
      }
    });
    videoEl.play().catch(() => {});
  } else if (status.kind === 'image' && mediaUrl) {
    mediaBox.innerHTML = `<img src="${escapeHtml(mediaUrl)}" alt="Status">`;
    if (status.body) {
      captionBox.textContent = status.body;
      captionBox.classList.remove('hidden');
    }
  } else {
    mediaBox.innerHTML = `<div class="wa-status-text-canvas" style="background:${escapeHtml(status.background || '#6c42d9')}">${escapeHtml(status.body || '')}</div>`;
  }

  statusViewerState.lastTick = performance.now();
  const tick = (now) => {
    if (!statusViewerState || statusViewerState.index !== idx) return;
    const dt = now - statusViewerState.lastTick;
    statusViewerState.lastTick = now;

    if (!statusViewerState.paused) {
      const bar = document.querySelector(`[data-wa-bar="${idx}"]`);
      if (statusViewerState.videoEl && statusViewerState.videoEl.duration > 0) {
        const pct = Math.min(100, (statusViewerState.videoEl.currentTime / statusViewerState.videoEl.duration) * 100);
        if (bar) bar.style.width = `${pct}%`;
      } else {
        statusViewerState.elapsed += dt;
        const pct = Math.min(100, (statusViewerState.elapsed / statusViewerState.duration) * 100);
        if (bar) bar.style.width = `${pct}%`;
        if (statusViewerState.elapsed >= statusViewerState.duration) {
          renderWaStatusSlide(idx + 1);
          return;
        }
      }
    }
    statusViewerState.rafId = requestAnimationFrame(tick);
  };
  statusViewerState.rafId = requestAnimationFrame(tick);
}

function bindWaStatusEvents() {
  $('wa-status-close').addEventListener('click', closeWaStatusViewer);
  $('wa-status-prev').addEventListener('click', () => {
    if (!statusViewerState) return;
    renderWaStatusSlide(Math.max(0, statusViewerState.index - 1));
  });
  $('wa-status-next').addEventListener('click', () => {
    if (!statusViewerState) return;
    renderWaStatusSlide(statusViewerState.index + 1);
  });

  const stage = $('wa-status-stage');
  let holdTimeout = null;
  let touchStartY = 0;
  let touchStartX = 0;

  stage.addEventListener('pointerdown', (e) => {
    if (!statusViewerState) return;
    touchStartY = e.clientY;
    touchStartX = e.clientX;
    holdTimeout = setTimeout(() => {
      if (!statusViewerState) return;
      statusViewerState.paused = true;
      if (statusViewerState.videoEl) statusViewerState.videoEl.pause();
    }, 180);
  });

  stage.addEventListener('pointerup', (e) => {
    clearTimeout(holdTimeout);
    const dy = e.clientY - touchStartY;
    const dx = e.clientX - touchStartX;
    if (dy < -55 && Math.abs(dy) > Math.abs(dx) && statusViewerState) {
      if (statusViewerState.isOwn) {
        openStatusViewersSheet();
      } else {
        statusViewerState.paused = true;
        if (statusViewerState.videoEl) statusViewerState.videoEl.pause();
        $('wa-status-reply-input').focus();
      }
      return;
    }
    if (statusViewerState && statusViewerState.paused && $('wa-viewers-sheet').classList.contains('hidden')) {
      statusViewerState.paused = false;
      statusViewerState.lastTick = performance.now();
      if (statusViewerState.videoEl) statusViewerState.videoEl.play().catch(() => {});
    }
  });

  const overlay = $('status-viewer-overlay');
  let footerStartY = 0;
  overlay.addEventListener('touchstart', (e) => {
    footerStartY = e.touches[0].clientY;
  }, { passive: true });
  overlay.addEventListener('touchend', (e) => {
    if (!statusViewerState) return;
    const dy = e.changedTouches[0].clientY - footerStartY;
    if (dy < -65) {
      if (statusViewerState.isOwn) {
        openStatusViewersSheet();
      } else {
        statusViewerState.paused = true;
        if (statusViewerState.videoEl) statusViewerState.videoEl.pause();
        $('wa-status-reply-input').focus();
      }
    }
  }, { passive: true });

  $('wa-status-viewers-btn').addEventListener('click', openStatusViewersSheet);
  $('wa-viewers-close').addEventListener('click', closeStatusViewersSheet);
  $('wa-viewers-backdrop').addEventListener('click', closeStatusViewersSheet);

  $('wa-status-delete').addEventListener('click', async () => {
    if (!statusViewerState) return;
    const current = statusViewerState.statuses[statusViewerState.index];
    if (!current || current.user_id !== me.id) return;
    if (!confirm('Hapus status ini?')) return;
    const { error } = await supabase.from('status_updates').delete().eq('id', current.id);
    if (error) return toast(error.message, 'error');
    toast('Status dihapus.');
    closeWaStatusViewer();
    await refreshStoriesStrip();
    await loadStatuses();
  });

  $('wa-status-reply-input').addEventListener('focus', () => {
    if (statusViewerState) {
      statusViewerState.paused = true;
      if (statusViewerState.videoEl) statusViewerState.videoEl.pause();
    }
  });

  $('wa-status-reply-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!statusViewerState || statusViewerState.isOwn) return;
    const text = $('wa-status-reply-input').value.trim();
    if (!text) return;
    const targetPerson = statusViewerState.person;
    const targetIdx = statusViewerState.index;
    const targetStatus = statusViewerState.statuses[targetIdx];
    const sendBtn = $('wa-status-reply-send');
    sendBtn.disabled = true;

    try {
      const statusSnippet = (targetStatus.body || (targetStatus.kind === 'video' ? 'Video Status' : 'Foto Status')).replace(/[\[\]|\n\r]/g, ' ').slice(0, 70);
      const formattedBody = `[STATUS_REPLY:${String(targetStatus.id).trim()}|${targetIdx}|${statusSnippet}]\n${text}`;
      closeWaStatusViewer();
      await openChat(targetPerson.id);
      await sendMessage({ body: formattedBody, kind: 'text' });
      toast('Balasan status terkirim.', 'success');
    } catch (err) {
      toast(err.message || 'Gagal membalas status.', 'error');
    } finally {
      sendBtn.disabled = false;
    }
  });
}

/* ============================================================================
   RIWAYAT CALL
   ============================================================================ */
function exitCallSelectMode() {
  callSelectMode = false;
  selectedCallIds.clear();
  $('call-select-actions').classList.add('hidden');
  renderCallHistoryRows();
}

function updateCallSelectToolbar() {
  $('call-select-actions').classList.toggle('hidden', !callSelectMode);
  $('call-delete-selected').textContent = `Hapus (${selectedCallIds.size})`;
  $('call-delete-selected').disabled = selectedCallIds.size === 0;
}

function renderCallHistoryRows() {
  if (!callRowsCache.length) {
    $('call-history').innerHTML = '<div class="empty-state"><div class="empty-icon">↗</div><strong>Belum ada panggilan</strong>Riwayat voice call dan video call akan muncul di sini.</div>';
    return;
  }
  $('call-history').innerHTML = callRowsCache.map((call) => {
    const otherId = call.caller_id === me.id ? call.callee_id : call.caller_id;
    const person = friends.find(f => f.id === otherId) || { display_name:'Teman', username:'user' };
    const missed = call.status === 'missed' || call.status === 'rejected';
    const isSelected = selectedCallIds.has(call.id);
    return `
      <div class="call-row ${isSelected ? 'selected' : ''}" data-call-id="${call.id}">
        ${callSelectMode ? `<span class="call-check">${isSelected ? '✓' : ''}</span>` : ''}
        ${avatarMarkup(person)}
        <div class="call-row-main">
          <strong>${escapeHtml(person.display_name)}</strong>
          <small>${call.kind === 'video' ? 'Video call' : 'Voice call'} · ${missed ? 'Tidak terjawab' : call.status === 'ended' ? 'Selesai' : call.status === 'ringing' ? 'Tidak dijawab' : 'Terhubung'} · ${dateTimeLabel(call.created_at)}</small>
        </div>
        <span class="call-row-kind">${call.kind === 'video' ? SVG_VIDEO : SVG_PHONE}</span>
      </div>
    `;
  }).join('');

  $('call-history').querySelectorAll('[data-call-id]').forEach(row => {
    const cid = row.dataset.callId;
    let timer = null;
    let didLongPress = false;

    row.addEventListener('pointerdown', () => {
      didLongPress = false;
      timer = setTimeout(() => {
        didLongPress = true;
        callSelectMode = true;
        selectedCallIds.add(cid);
        updateCallSelectToolbar();
        renderCallHistoryRows();
      }, 420);
    });
    ['pointerup', 'pointerleave', 'pointercancel', 'touchmove'].forEach(evt => {
      row.addEventListener(evt, () => clearTimeout(timer), { passive: true });
    });
    row.addEventListener('contextmenu', e => {
      e.preventDefault();
      callSelectMode = true;
      selectedCallIds.add(cid);
      updateCallSelectToolbar();
      renderCallHistoryRows();
    });
    row.addEventListener('click', () => {
      if (didLongPress) return;
      if (callSelectMode) {
        if (selectedCallIds.has(cid)) selectedCallIds.delete(cid);
        else selectedCallIds.add(cid);
        if (selectedCallIds.size === 0) exitCallSelectMode();
        else { updateCallSelectToolbar(); renderCallHistoryRows(); }
      }
    });
  });
}

async function loadCallHistory() {
  const { data, error } = await supabase
    .from('calls')
    .select('id,caller_id,callee_id,kind,status,created_at,answered_at,ended_at')
    .or(`caller_id.eq.${me.id},callee_id.eq.${me.id}`)
    .order('created_at', { ascending:false })
    .limit(150);
  if (error) { $('call-history').innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`; return; }
  callRowsCache = data || [];
  updateCallSelectToolbar();
  renderCallHistoryRows();
}

/* ============================================================================
   STIKER ALA TELEGRAM
   ============================================================================ */
async function loadStickers() {
  const { data: packs } = await supabase.from('sticker_packs').select('id,title,source,owner_id,created_at').order('created_at', { ascending: false });
  const { data: items } = await supabase.from('sticker_items').select('id,pack_id,owner_id,storage_path,emoji,created_at').order('created_at', { ascending: true });
  stickerPacks = packs || [];
  stickerItems = (items || []).map(item => ({
    ...item,
    url: supabase.storage.from('stickers').getPublicUrl(item.storage_path).data.publicUrl,
    pack: stickerPacks.find(p => p.id === item.pack_id)
  }));
}

function formatStickerPackDisplayName(pack) {
  if (!pack) return 'Stiker Saya';
  const rawTitle = String(pack.title || '').trim();
  if (pack.source === 'telegram') {
    if (!rawTitle) return '@telegram_stickers';
    return rawTitle.startsWith('@') ? rawTitle : `@${rawTitle.replace(/\s+/g, '_')}`;
  }
  return rawTitle || 'Stiker Saya';
}

function ensureStickerDrawerElement() {
  let drawer = $('sticker-drawer');
  if (drawer) return drawer;
  drawer = document.createElement('div');
  drawer.id = 'sticker-drawer';
  drawer.className = 'sticker-drawer hidden';
  $('chat-screen').appendChild(drawer);
  return drawer;
}

function closeStickerDrawer() {
  const drawer = $('sticker-drawer');
  if (drawer) drawer.classList.add('hidden');
}

function openStickerPicker() {
  const drawer = ensureStickerDrawerElement();
  if (!drawer.classList.contains('hidden')) {
    closeStickerDrawer();
    $('message-input')?.focus({ preventScroll: true });
    return;
  }

  const mineItems = stickerItems.filter(s => s.owner_id === me.id || s.pack?.owner_id === me.id);
  const byId = new Map(mineItems.map(s => [s.id, s]));
  const recentIds = getRecentStickerIds();
  const recentStickers = recentIds.map(id => byId.get(id)).filter(Boolean);

  const packGroups = [];
  const usedPackIds = new Set();

  for (const pack of stickerPacks) {
    const itemsInPack = mineItems.filter(s => s.pack_id === pack.id);
    if (!itemsInPack.length) continue;
    usedPackIds.add(pack.id);
    packGroups.push({
      id: pack.id,
      title: formatStickerPackDisplayName(pack),
      thumbUrl: itemsInPack[0].url,
      items: itemsInPack
    });
  }

  const ungrouped = mineItems.filter(s => !usedPackIds.has(s.pack_id));
  if (ungrouped.length) {
    packGroups.push({
      id: 'custom-misc',
      title: 'Stiker Saya',
      thumbUrl: ungrouped[0].url,
      items: ungrouped
    });
  }

  drawer.innerHTML = `
    <div class="sticker-pack-bar">
      <button type="button" class="sticker-tab-btn active" data-sticker-jump="sec-recent" title="Terakhir Digunakan">🕒</button>
      ${packGroups.map(g => `
        <button type="button" class="sticker-tab-btn" data-sticker-jump="sec-pack-${escapeHtml(g.id)}" title="${escapeHtml(g.title)}">
          <img src="${escapeHtml(g.thumbUrl)}" alt="${escapeHtml(g.title)}">
        </button>
      `).join('')}
      <div class="sticker-bar-actions">
        <button type="button" id="drawer-import-tg" class="btn secondary small" style="padding:5px 9px;font-size:0.75rem">＋ Impor Tele</button>
        <button type="button" id="drawer-close-sticker" class="sticker-tab-btn" aria-label="Tutup">×</button>
      </div>
    </div>

    <div class="sticker-drawer-body" id="sticker-drawer-body">
      <div class="sticker-section" id="sec-recent">
        <div class="sticker-section-head">
          <span>Terakhir Digunakan</span>
          <span style="font-size:0.72rem;opacity:0.75">${recentStickers.length} stiker</span>
        </div>
        <div class="sticker-tg-grid">
          <button type="button" id="drawer-make-sticker" class="sticker-tg-cell sticker-create-tile">
            <span style="font-size:1.25rem;line-height:1">＋</span>
            <span>Buat</span>
          </button>
          ${recentStickers.map(s => `
            <button type="button" class="sticker-tg-cell" data-send-sticker="${s.id}">
              <img src="${escapeHtml(s.url)}" alt="Stiker" loading="lazy">
            </button>
          `).join('')}
        </div>
      </div>

      ${packGroups.map(g => `
        <div class="sticker-section" id="sec-pack-${escapeHtml(g.id)}">
          <div class="sticker-section-head">
            <span>${escapeHtml(g.title)}</span>
            <span style="font-size:0.72rem;opacity:0.75">${g.items.length}</span>
          </div>
          <div class="sticker-tg-grid">
            ${g.items.map(s => `
              <button type="button" class="sticker-tg-cell" data-send-sticker="${s.id}">
                <img src="${escapeHtml(s.url)}" alt="Stiker" loading="lazy">
              </button>
            `).join('')}
          </div>
        </div>
      `).join('')}

      ${!packGroups.length && !recentStickers.length ? `<p class="modal-help" style="text-align:center;padding:12px">Ketuk <b>Buat</b> untuk bikin stiker dari foto atau <b>＋ Impor Tele</b> untuk impor paket stiker Telegram.</p>` : ''}
    </div>
  `;

  drawer.classList.remove('hidden');
  history.pushState({ screen: 'stickers' }, '');
  scrollMessagesToBottom(false);

  $('drawer-close-sticker').addEventListener('pointerdown', (e) => e.preventDefault());
  $('drawer-close-sticker').addEventListener('click', () => {
    closeStickerDrawer();
    $('message-input')?.focus({ preventScroll: true });
  });
  $('drawer-make-sticker').addEventListener('click', makeSticker);
  $('drawer-import-tg').addEventListener('click', importTelegramStickers);

  drawer.querySelectorAll('[data-sticker-jump]').forEach(tabBtn => {
    tabBtn.addEventListener('pointerdown', (e) => e.preventDefault());
    tabBtn.addEventListener('click', () => {
      drawer.querySelectorAll('[data-sticker-jump]').forEach(b => b.classList.remove('active'));
      tabBtn.classList.add('active');
      const target = document.getElementById(tabBtn.dataset.stickerJump);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  drawer.querySelectorAll('[data-send-sticker]').forEach(btn => {
    btn.addEventListener('pointerdown', (e) => e.preventDefault());
    btn.addEventListener('click', async () => {
      const item = stickerItems.find(s => s.id === btn.dataset.sendSticker);
      if (!item) return;
      try {
        pushRecentStickerId(item.id);
        await sendMessage({
          kind: 'sticker',
          media_path: item.storage_path,
          reply_to: replyTarget?.id || null,
          keepKeyboard: true
        });
      } catch (e) {
        toast(e.message, 'error');
      }
    });
  });
}

function makeSticker() {
  openModal('Buat stiker dari foto', `<div class="modal-form"><label>Pilih foto<input id="sticker-photo" class="field-input" type="file" accept="image/png,image/jpeg,image/webp"></label><label>Nama paket / label<input id="sticker-emoji" class="field-input" maxlength="24" value="Stiker Saya"></label><div class="modal-actions"><button class="btn secondary" data-close-modal>Batal</button><button id="save-sticker" class="btn primary">Simpan stiker</button></div></div>`);
  $('save-sticker').addEventListener('click', async e => {
    const btn = e.currentTarget; setBusy(btn, true, 'Menyimpan…');
    try {
      const file = $('sticker-photo').files[0];
      if (!file) throw new Error('Pilih foto dulu.');
      if (file.size > 2 * 1024 * 1024) throw new Error('Foto stiker maksimal 2 MB.');
      const packTitle = $('sticker-emoji').value.trim() || 'Stiker Saya';
      let pack = stickerPacks.find(p => p.owner_id === me.id && p.source === 'custom' && p.title === packTitle);
      if (!pack) {
        const packId = crypto.randomUUID();
        const { data: createdPack, error: packError } = await supabase.from('sticker_packs').insert({ id: packId, owner_id: me.id, title: packTitle, source: 'custom' }).select().single();
        if (packError) throw packError;
        pack = createdPack;
      }
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/jpeg' ? 'jpg' : 'webp';
      const path = `${me.id}/${pack.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('stickers').upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;
      const { error } = await supabase.from('sticker_items').insert({ pack_id: pack.id, owner_id: me.id, storage_path: path, emoji: 'Sticker' });
      if (error) throw error;
      await loadStickers();
      closeModal();
      toast('Stiker tersimpan.', 'success');
      if (currentChat) {
        closeStickerDrawer();
        openStickerPicker();
      }
    } catch (err) { toast(err.message, 'error'); setBusy(btn, false); }
  });
}

async function importTelegramStickers() {
  openModal('Impor paket Telegram', `<div class="modal-form"><label>Link paket stiker<input id="telegram-pack-link" class="field-input" placeholder="https://t.me/addstickers/NamaPaket"></label><p class="modal-help">Nama paket (@namapaket) akan disimpan otomatis dan dipisah per paket.</p><div class="modal-actions"><button class="btn secondary" data-close-modal>Batal</button><button id="telegram-import-submit" class="btn primary">Impor paket</button></div></div>`);
  $('telegram-import-submit').addEventListener('click', async e => {
    const btn = e.currentTarget; setBusy(btn, true, 'Mengimpor…');
    try {
      const rawInput = $('telegram-pack-link').value.trim();
      const slugMatch = rawInput.match(/addstickers\/([a-zA-Z0-9_]+)/i);
      const packSlug = slugMatch ? slugMatch[1] : rawInput.replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '');

      const { data:{ session: current } } = await supabase.auth.getSession();
      const response = await fetch('/api/import-telegram-stickers', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${current.access_token}` },
        body:JSON.stringify({ name: rawInput })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Impor gagal');

      if (packSlug) {
        const { data: latestPacks } = await supabase
          .from('sticker_packs')
          .select('id,title,source')
          .eq('owner_id', me.id)
          .order('created_at', { ascending: false })
          .limit(1);
        const newest = latestPacks?.[0];
        if (newest) {
          const formattedPackName = `@${packSlug}`;
          await supabase.from('sticker_packs').update({ title: formattedPackName, source: 'telegram' }).eq('id', newest.id);
        }
      }

      await loadStickers();
      toast(`${result.count} stiker (@${packSlug || 'Telegram'}) berhasil diimpor.`, 'success');
      closeModal();
      if (currentChat) {
        closeStickerDrawer();
        openStickerPicker();
      }
    } catch (err) {
      toast(err.message, 'error');
      setBusy(btn, false);
    }
  });
}

/* ============================================================================
   PENGATURAN: PRIVASI ONLINE & TERAKHIR DILIHAT ALA WHATSAPP (TERPISAH) + SUARA
   ============================================================================ */
function openSoundPickerModal(type) {
  const normalized = type === 'videocall' ? 'call' : type;
  const labelTitle = normalized === 'chat' ? 'Suara Notifikasi Chat' : 'Suara Panggilan (Call & Video Call)';
  const list = getSoundLibrary(normalized);
  const activeId = getSelectedSoundId(normalized);
  const items = [
    { id: 'default', name: 'Default Sistem HP', sub: 'Nada bawaan notifikasi / dering HP', isDefault: true },
    ...list
  ];

  openModal(labelTitle, `
    <div class="modal-form">
      <p class="modal-help">Catatan: PWA tidak dapat mengganti suara channel notifikasi Android. File impor disimpan untuk pratinjau dan pemutaran saat aplikasi aktif.</p>
      <div class="owner-account-browser" style="max-height:300px">
        ${items.map(item => {
          const isSelected = activeId === item.id;
          return `
            <button type="button" class="owner-account-item ${isSelected ? 'selected' : ''}" data-choose-sound="${escapeHtml(item.id)}">
              <span class="owner-account-left">
                <span class="sound-icon-chip">${item.isDefault ? '🔔' : '🎵'}</span>
                <span class="owner-account-meta">
                  <strong>${escapeHtml(item.name)}</strong>
                  <small>${escapeHtml(item.sub || 'Suara kustom')}</small>
                </span>
              </span>
              <span class="owner-account-badge">${isSelected ? 'Terpasang ✓' : 'Pilih'}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="modal-actions">
        <button type="button" class="btn secondary" data-close-modal>Tutup</button>
        <button type="button" id="modal-import-sound-btn" class="btn primary">＋ Impor Suara Baru</button>
        <input id="modal-import-sound-file" type="file" accept="audio/*" hidden>
      </div>
    </div>
  `, { focus: false });

  $('modal-import-sound-btn').addEventListener('click', () => $('modal-import-sound-file').click());
  $('modal-import-sound-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    importCustomSoundFile(normalized, file, () => {
      closeModal();
      openSoundPickerModal(normalized);
    });
    e.target.value = '';
  });

  $('modal-card').querySelectorAll('[data-choose-sound]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const sid = btn.dataset.chooseSound;
      saveLocalPrefs({ [`selectedSoundId_${normalized}`]: sid });
      const chosen = sid === 'default' ? null : getSoundLibrary(normalized).find(x => x.id === sid);
      if (chosen) await playCustomSoundById(sid, { type: normalized, loop: false });
      else await triggerPreviewSystemNotification(normalized, 'Default Sistem HP');
      closeModal();
      renderSettings();
      toast(`${labelTitle}: ${chosen ? chosen.name : 'Default Sistem HP'}`, 'success');
    });
  });
}

async function importCustomSoundFile(type, file, onDone = null) {
  const normalized = type === 'videocall' ? 'call' : type;
  if (!file) return;
  if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|aac|ogg|opus|wav|flac|webm)$/i.test(file.name || '')) {
    return toast('Pilih file audio yang valid.', 'error');
  }
  if (file.size > 10 * 1024 * 1024) {
    return toast('Ukuran file suara maksimal 10 MB.', 'error');
  }
  try {
    const cleanName = (file.name || `suara-${Date.now()}`).replace(/\.[a-z0-9]+$/i, '').slice(0, 36);
    const id = `${normalized}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await mediaDbPut('sounds', { id, name: cleanName, type: normalized, blob: file });
    const existing = getSoundLibrary(normalized).filter(item => !item.dataUrl);
    saveLocalPrefs({
      [`soundLibrary_${normalized}`]: [{ id, name: cleanName, sub: file.name }, ...existing],
      [`selectedSoundId_${normalized}`]: id
    });
    await playCustomSoundById(id, { type: normalized, loop: false });
    renderSettings();
    toast(`File "${cleanName}" tersimpan. Suara kustom dipakai saat aplikasi terbuka.`, 'success');
    if (typeof onDone === 'function') onDone();
  } catch (error) {
    console.error('Import custom sound:', error);
    toast(error.message || 'Gagal mengimpor suara. Periksa ruang penyimpanan perangkat.', 'error');
  }
}

function getPrivacySummaryLabel(category) {
  const prefs = getLocalPrefs();
  const modeKey = category === 'online' ? 'onlinePrivacyMode' : category === 'lastSeen' ? 'lastSeenPrivacyMode' : 'statusPrivacyMode';
  const excKey = category === 'online' ? 'onlineExcluded' : category === 'lastSeen' ? 'lastSeenExcluded' : 'statusExcluded';
  const incKey = category === 'online' ? 'onlineIncluded' : category === 'lastSeen' ? 'lastSeenIncluded' : 'statusIncluded';

  const defaultMode = category === 'online'
    ? (profile?.show_online === false ? 'nobody' : 'all')
    : category === 'lastSeen'
      ? (profile?.show_last_seen === false ? 'nobody' : 'all')
      : (profile?.show_status_to_friends === false ? 'nobody' : 'all');

  const mode = prefs[modeKey] || defaultMode;
  if (mode === 'nobody') return 'Tidak ada';
  if (mode === 'except') return `Teman saya kecuali (${(prefs[excKey] || []).length})`;
  if (mode === 'only') return `Hanya bagikan dengan (${(prefs[incKey] || []).length})`;
  return 'Semua teman saya';
}

function openWaPrivacyCategoryModal(category) {
  const titles = {
    online: 'Siapa yang dapat melihat saat saya Online',
    lastSeen: 'Siapa yang dapat melihat Terakhir Dilihat',
    status: 'Siapa yang dapat melihat Status saya'
  };
  const modeKey = category === 'online' ? 'onlinePrivacyMode' : category === 'lastSeen' ? 'lastSeenPrivacyMode' : 'statusPrivacyMode';
  const excKey = category === 'online' ? 'onlineExcluded' : category === 'lastSeen' ? 'lastSeenExcluded' : 'statusExcluded';
  const incKey = category === 'online' ? 'onlineIncluded' : category === 'lastSeen' ? 'lastSeenIncluded' : 'statusIncluded';

  const prefs = getLocalPrefs();
  const defaultMode = category === 'online'
    ? (profile?.show_online === false ? 'nobody' : 'all')
    : category === 'lastSeen'
      ? (profile?.show_last_seen === false ? 'nobody' : 'all')
      : (profile?.show_status_to_friends === false ? 'nobody' : 'all');
  const currentMode = prefs[modeKey] || defaultMode;

  const options = [
    { id: 'all', title: 'Semua teman saya', sub: 'Terlihat oleh seluruh daftar teman', icon: '👥' },
    { id: 'except', title: 'Teman saya kecuali…', sub: `Sembunyikan dari ${(prefs[excKey] || []).length} teman`, icon: '🚫' },
    { id: 'only', title: 'Hanya bagikan dengan…', sub: `Khusus ${(prefs[incKey] || []).length} teman terpilih`, icon: '✓' },
    { id: 'nobody', title: 'Tidak ada', sub: 'Sembunyikan dari semua orang', icon: '🔒' }
  ];

  openModal(titles[category], `
    <div class="modal-form">
      <div class="owner-account-browser" style="max-height:310px">
        ${options.map(opt => {
          const isSelected = currentMode === opt.id;
          return `
            <button type="button" class="owner-account-item ${isSelected ? 'selected' : ''}" data-wa-priv-opt="${opt.id}">
              <span class="owner-account-left">
                <span class="sound-icon-chip">${opt.icon}</span>
                <span class="owner-account-meta">
                  <strong>${escapeHtml(opt.title)}</strong>
                  <small>${escapeHtml(opt.sub)}</small>
                </span>
              </span>
              <span class="owner-account-badge">${isSelected ? 'Aktif ✓' : 'Pilih'}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="modal-actions">
        <button type="button" class="btn secondary" data-close-modal>Tutup</button>
      </div>
    </div>
  `, { focus: false });

  $('modal-card').querySelectorAll('[data-wa-priv-opt]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const picked = btn.dataset.waPrivOpt;
      saveLocalPrefs({ [modeKey]: picked });

      if (picked === 'except' || picked === 'only') {
        closeModal();
        openWaPrivacyFriendPicker(category, picked);
        return;
      }

      await syncPrivacyFlagsToDb();
      closeModal();
      renderSettings();
      toast('Pengaturan privasi diperbarui.', 'success');
    });
  });
}

function openWaPrivacyFriendPicker(category, mode) {
  const excKey = category === 'online' ? 'onlineExcluded' : category === 'lastSeen' ? 'lastSeenExcluded' : 'statusExcluded';
  const incKey = category === 'online' ? 'onlineIncluded' : category === 'lastSeen' ? 'lastSeenIncluded' : 'statusIncluded';
  const prefs = getLocalPrefs();
  const currentSet = new Set(mode === 'except' ? (prefs[excKey] || []) : (prefs[incKey] || []));

  const label = mode === 'except' ? 'Sembunyikan dari teman…' : 'Hanya bagikan dengan teman…';

  openModal(label, `
    <div class="modal-form">
      <div class="owner-account-browser" style="max-height:310px">
        ${friends.length ? friends.map(f => `
          <label class="settings-row" style="cursor:pointer;padding:8px 6px">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              ${avatarMarkup(f)}
              <div style="min-width:0">
                <strong style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(f.display_name)}</strong>
                <small>@${escapeHtml(f.username)}</small>
              </div>
            </div>
            <input type="checkbox" class="switch" data-priv-friend="${f.id}" ${currentSet.has(f.id) ? 'checked' : ''}>
          </label>
        `).join('') : '<p class="modal-help">Belum ada teman.</p>'}
      </div>
      <div class="modal-actions">
        <button type="button" class="btn secondary" data-close-modal>Batal</button>
        <button type="button" id="save-wa-priv-friends" class="btn primary">Simpan</button>
      </div>
    </div>
  `, { focus: false });

  $('save-wa-priv-friends').addEventListener('click', async () => {
    const picked = [];
    $('modal-card').querySelectorAll('[data-priv-friend]:checked').forEach(cb => picked.push(cb.dataset.privFriend));
    if (mode === 'except') saveLocalPrefs({ [excKey]: picked });
    else saveLocalPrefs({ [incKey]: picked });
    await syncPrivacyFlagsToDb();
    closeModal();
    renderSettings();
    toast('Daftar privasi teman disimpan.', 'success');
  });
}

async function syncPrivacyFlagsToDb() {
  const prefs = getLocalPrefs();
  const onlineMode = prefs.onlinePrivacyMode || 'all';
  const lastSeenMode = prefs.lastSeenPrivacyMode || 'all';
  const statusMode = prefs.statusPrivacyMode || 'all';

  const values = {
    show_online: onlineMode !== 'nobody',
    show_last_seen: lastSeenMode !== 'nobody',
    show_status_to_friends: statusMode !== 'nobody'
  };
  const { error } = await supabase.from('profiles').update(values).eq('id', me.id);
  if (!error) {
    profile = { ...profile, ...values };
  }
  await writePresence(document.visibilityState !== 'hidden');
  await refreshFriends();
  await renderChatList();
  await refreshStoriesStrip();
}

function renderOwnerAccountBrowser(filterText = '') {
  const listEl = $('owner-account-list');
  if (!listEl) return;

  const q = filterText.trim().toLowerCase().replace(/^@/, '');
  const candidates = ownerAccountsCache
    .filter(u => u.id !== me.id && !u.is_owner)
    .filter(u => !q || String(u.username || '').toLowerCase().includes(q) || String(u.display_name || '').toLowerCase().includes(q));

  if (!candidates.length) {
    listEl.innerHTML = `<p class="modal-help" style="margin:6px 4px">${q ? 'Tidak ada akun yang cocok dengan pencarian.' : 'Belum ada akun anggota terdaftar di database.'}</p>`;
    return;
  }

  listEl.innerHTML = candidates.map(u => {
    const isSelected = selectedDeleteAccountId === u.id;
    return `
      <button type="button" class="owner-account-item ${isSelected ? 'selected' : ''}" data-pick-account="${escapeHtml(u.id)}" data-pick-username="${escapeHtml(u.username)}">
        <span class="owner-account-left">
          ${avatarMarkup(u)}
          <span class="owner-account-meta">
            <strong>${escapeHtml(u.display_name || u.username)}</strong>
            <small>@${escapeHtml(u.username)}</small>
          </span>
        </span>
        <span class="owner-account-badge">${isSelected ? 'Terpilih ✓' : 'Pilih'}</span>
      </button>
    `;
  }).join('');

  listEl.querySelectorAll('[data-pick-account]').forEach(btn => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.pickAccount;
      const uname = btn.dataset.pickUsername;
      if (selectedDeleteAccountId === uid) {
        selectedDeleteAccountId = '';
        if ($('delete-account-username')) $('delete-account-username').value = '';
      } else {
        selectedDeleteAccountId = uid;
        if ($('delete-account-username')) $('delete-account-username').value = uname;
      }
      renderOwnerAccountBrowser($('owner-account-search')?.value || '');
    });
  });
}

async function loadOwnerAccountList() {
  const listEl = $('owner-account-list');
  if (!listEl) return;
  listEl.innerHTML = '<p class="modal-help" style="margin:6px 4px">Mengambil daftar akun dari database…</p>';
  try {
    const { data: { session: current } } = await supabase.auth.getSession();
    const response = await fetch('/api/delete-user', {
      method: 'GET',
      headers: { Authorization: `Bearer ${current.access_token}` }
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Gagal mengambil daftar akun.');

    ownerAccountsCache = result.users || [];
    if (selectedDeleteAccountId && !ownerAccountsCache.some(u => u.id === selectedDeleteAccountId)) {
      selectedDeleteAccountId = '';
    }
    renderOwnerAccountBrowser($('owner-account-search')?.value || '');
  } catch (err) {
    listEl.innerHTML = `<p class="modal-help" style="margin:6px 4px">Gagal memuat akun: ${escapeHtml(err.message)}</p>`;
  }
}

async function deleteAccount(e) {
  const btn = e.currentTarget;
  const manualInput = $('delete-account-username');
  const manualUsername = manualInput?.value?.trim().toLowerCase().replace(/^@/, '') || '';
  const selectedUser = ownerAccountsCache.find(u => u.id === selectedDeleteAccountId);

  if (!selectedUser && !manualUsername) {
    return toast('Pilih akun dari daftar database atau ketik username target.', 'error');
  }

  const labelTarget = selectedUser ? `${selectedUser.display_name} (@${selectedUser.username})` : `@${manualUsername}`;
  if (!confirm(`Yakin ingin menghapus permanen akun ${labelTarget}? Tindakan ini tidak bisa dibatalkan.`)) {
    return;
  }

  setBusy(btn, true, 'Menghapus…');
  try {
    const { data: { session: current } } = await supabase.auth.getSession();
    const response = await fetch('/api/delete-user', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${current.access_token}`
      },
      body: JSON.stringify({
        userId: selectedUser?.id || undefined,
        username: !selectedUser ? manualUsername : undefined
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Gagal menghapus akun.');

    selectedDeleteAccountId = '';
    if (manualInput) manualInput.value = '';
    toast(`Akun @${result.deleted?.username || manualUsername} berhasil dihapus.`, 'success');
    await loadOwnerAccountList();
    await refreshFriends();
    await renderChatList();
  } catch (error) {
    toast(error.message, 'error');
  } finally {
    setBusy(btn, false);
  }
}

function renderSettings() {
  if (!profile) return;
  const currentTheme = document.body.dataset.theme || 'liquid-glass';
  const dark = document.body.dataset.mode === 'dark';
  const prefs = getLocalPrefs();
  const activeChatSound = getActiveCustomSound('chat');
  const activeCallSound = getActiveCustomSound('call');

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
      <h3>Privasi Online, Terakhir Dilihat & Status</h3>
      <p class="modal-help" style="margin-bottom:10px">Atur secara terpisah siapa saja yang dapat melihat status Online, Terakhir Dilihat, dan Status 24 jam kamu.</p>

      <div style="display:flex;flex-direction:column;gap:10px">
        <button type="button" id="open-priv-online" class="sound-picker-trigger">
          <span class="owner-account-left">
            <span class="sound-icon-chip">🟢</span>
            <span class="owner-account-meta">
              <strong>Status Online</strong>
              <small>${escapeHtml(getPrivacySummaryLabel('online'))}</small>
            </span>
          </span>
          <span class="owner-account-badge">Atur ▾</span>
        </button>

        <button type="button" id="open-priv-lastseen" class="sound-picker-trigger">
          <span class="owner-account-left">
            <span class="sound-icon-chip">🕒</span>
            <span class="owner-account-meta">
              <strong>Terakhir Dilihat</strong>
              <small>${escapeHtml(getPrivacySummaryLabel('lastSeen'))}</small>
            </span>
          </span>
          <span class="owner-account-badge">Atur ▾</span>
        </button>

        <button type="button" id="open-priv-status" class="sound-picker-trigger">
          <span class="owner-account-left">
            <span class="sound-icon-chip">⭕</span>
            <span class="owner-account-meta">
              <strong>Status 24 Jam (SW)</strong>
              <small>${escapeHtml(getPrivacySummaryLabel('status'))}</small>
            </span>
          </span>
          <span class="owner-account-badge">Atur ▾</span>
        </button>
      </div>
    </section>

    <section class="settings-card">
      <h3>Suara & Notifikasi</h3>
      <p class="modal-help" style="margin-bottom:10px">Nada notifikasi saat aplikasi berjalan memakai file impor. Saat aplikasi di latar, nada tetap mengikuti channel notifikasi Android.</p>
      <div class="settings-row">
        <div><strong>Tes notifikasi sistem HP</strong><small>Uji nada bawaan Android. Nada impor dipratinjau saat dipilih.</small></div>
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

      <div style="margin-top:14px">
        <div class="settings-row" style="padding:4px 0 8px">
          <div><strong>Suara Notifikasi Chat</strong><small>Dipakai saat pesan baru masuk.</small></div>
          <button type="button" id="import-sound-chat-btn" class="btn secondary small">＋ Impor</button>
          <input id="import-sound-chat-file" type="file" accept="audio/*" hidden>
        </div>
        <button type="button" id="open-sound-picker-chat" class="sound-picker-trigger">
          <span class="owner-account-left">
            <span class="sound-icon-chip">${activeChatSound ? '🎵' : '🔔'}</span>
            <span class="owner-account-meta">
              <strong>${escapeHtml(activeChatSound ? activeChatSound.name : 'Default Sistem HP')}</strong>
              <small>Ketuk untuk pilih dari ${getSoundLibrary('chat').length + 1} daftar suara</small>
            </span>
          </span>
          <span class="owner-account-badge">Ganti ▾</span>
        </button>
      </div>

      <div style="margin-top:14px">
        <div class="settings-row" style="padding:4px 0 8px">
          <div><strong>Suara Panggilan (Call & Video Call)</strong><small>Berlaku untuk voice call dan video call.</small></div>
          <button type="button" id="import-sound-call-btn" class="btn secondary small">＋ Impor</button>
          <input id="import-sound-call-file" type="file" accept="audio/*" hidden>
        </div>
        <button type="button" id="open-sound-picker-call" class="sound-picker-trigger">
          <span class="owner-account-left">
            <span class="sound-icon-chip">${activeCallSound ? '🎵' : '🔔'}</span>
            <span class="owner-account-meta">
              <strong>${escapeHtml(activeCallSound ? activeCallSound.name : 'Default Sistem HP')}</strong>
              <small>Ketuk untuk pilih dari ${getSoundLibrary('call').length + 1} daftar suara</small>
            </span>
          </span>
          <span class="owner-account-badge">Ganti ▾</span>
        </button>
      </div>
    </section>

    <section class="settings-card">
      <h3>Tampilan</h3>
      <div class="settings-row"><div><strong>Dark mode</strong><small>Ubah tampilan seluruh aplikasi.</small></div><input id="dark-mode-switch" class="switch" type="checkbox" ${dark ? 'checked' : ''}></div>
      <h3 style="margin-top:16px">Pilih gaya UI</h3>
      <div class="theme-grid">${THEMES.map(t => `<button class="theme-choice ${currentTheme === t[0] ? 'active' : ''}" data-theme-choice="${t[0]}"><strong>${t[1]}</strong><small>${t[2]}</small></button>`).join('')}</div>
    </section>

    ${profile.is_owner ? `
      <section class="settings-card">
        <h3>Owner panel · Buat akun</h3>
        <p class="modal-help">Hanya owner yang dapat membuat akun. Pendaftaran publik tidak disediakan.</p>
        <label class="modal-form">Username<input id="new-account-username" class="field-input" maxlength="24" placeholder="username_baru"></label>
        <label class="modal-form">Nama tampilan<input id="new-account-name" class="field-input" maxlength="48" placeholder="Nama pengguna"></label>
        <label class="modal-form">Password<input id="new-account-password" class="field-input" type="password" minlength="10" placeholder="Minimal 10 karakter"></label>
        <button id="create-account-button" class="btn primary small">＋ Buat akun</button>
      </section>

      <section class="settings-card">
        <h3>Owner panel · Hapus akun</h3>
        <p class="modal-help">Pilih akun langsung dari daftar database di bawah atau ketik username target.</p>
        <label class="modal-form">Cari akun terdaftar
          <input id="owner-account-search" class="field-input" placeholder="Filter username atau nama…">
        </label>
        <div id="owner-account-list" class="owner-account-browser">
          <p class="modal-help" style="margin:6px 4px">Mengambil daftar akun dari database…</p>
        </div>
        <label class="modal-form" style="margin-top:10px">Username target terpilih / manual
          <input id="delete-account-username" class="field-input" maxlength="24" placeholder="username_target">
        </label>
        <div class="settings-actions">
          <button id="delete-account-button" class="btn danger small">Hapus akun permanen</button>
          <button id="refresh-account-list-button" type="button" class="btn secondary small">Refresh daftar</button>
        </div>
      </section>
    ` : ''}

    <section class="settings-card">
      <h3>Stiker</h3>
      <p class="modal-help">Buat stiker dari foto atau impor paket Telegram statis.</p>
      <div class="settings-actions"><button id="settings-sticker-create" class="btn secondary small">Buat stiker</button><button id="settings-sticker-import" class="btn secondary small">Impor Telegram</button></div>
    </section>

    <section class="settings-card">
      <h3>Tentang Aplikasi Putxz Chat</h3>
      <p class="modal-help">
        <strong>Putxz Chat · Versi 1.0</strong><br>
        Aplikasi pesan instan pribadi dengan obrolan real-time, stiker paket Telegram, status 24 jam, berbagi layar, serta panggilan suara & video terenkripsi WebRTC.
      </p>
    </section>
  `;

  $('dark-mode-switch').addEventListener('change', e => { setTheme(document.body.dataset.theme, e.target.checked ? 'dark' : 'light'); renderSettings(); });
  $('settings-content').querySelectorAll('[data-theme-choice]').forEach(btn => btn.addEventListener('click', () => { setTheme(btn.dataset.themeChoice, document.body.dataset.mode); renderSettings(); toast(`Tema ${btn.dataset.themeChoice} diterapkan.`, 'success'); }));
  $('save-profile').addEventListener('click', saveProfile);
  $('delete-avatar-button')?.addEventListener('click', deleteMyAvatar);
  $('logout-button').addEventListener('click', logout);
  $('create-account-button')?.addEventListener('click', createAccount);
  $('owner-account-search')?.addEventListener('input', e => renderOwnerAccountBrowser(e.target.value));
  $('delete-account-username')?.addEventListener('input', e => {
    const typed = e.target.value.trim().toLowerCase().replace(/^@/, '');
    const matched = ownerAccountsCache.find(u => u.id !== me.id && !u.is_owner && String(u.username || '').toLowerCase() === typed);
    selectedDeleteAccountId = matched ? matched.id : '';
    renderOwnerAccountBrowser($('owner-account-search')?.value || '');
  });
  $('delete-account-button')?.addEventListener('click', deleteAccount);
  $('refresh-account-list-button')?.addEventListener('click', loadOwnerAccountList);
  if (profile.is_owner) loadOwnerAccountList();
  $('settings-sticker-create').addEventListener('click', makeSticker);
  $('settings-sticker-import').addEventListener('click', importTelegramStickers);

  $('open-priv-online')?.addEventListener('click', () => openWaPrivacyCategoryModal('online'));
  $('open-priv-lastseen')?.addEventListener('click', () => openWaPrivacyCategoryModal('lastSeen'));
  $('open-priv-status')?.addEventListener('click', () => openWaPrivacyCategoryModal('status'));

  $('test-system-notif').addEventListener('click', async () => {
    await triggerPreviewSystemNotification('chat', 'Default Sistem HP');
    toast('Notifikasi sistem dikirim.', 'success');
  });

  $('mute-all-chat-sound').addEventListener('change', e => saveLocalPrefs({ muteAllChatSounds: e.target.checked }));
  $('mute-all-call-sound').addEventListener('change', e => saveLocalPrefs({ muteAllCallSounds: e.target.checked }));

  $('open-sound-picker-chat')?.addEventListener('click', () => openSoundPickerModal('chat'));
  $('open-sound-picker-call')?.addEventListener('click', () => openSoundPickerModal('call'));

  $('import-sound-chat-btn')?.addEventListener('click', () => $('import-sound-chat-file')?.click());
  $('import-sound-chat-file')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) importCustomSoundFile('chat', file);
    e.target.value = '';
  });

  $('import-sound-call-btn')?.addEventListener('click', () => $('import-sound-call-file')?.click());
  $('import-sound-call-file')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) importCustomSoundFile('call', file);
    e.target.value = '';
  });
}

async function deleteMyAvatar() {
  if (!confirm('Hapus foto profil kamu?')) return;
  try {
    if (profile.avatar_path) {
      await supabase.storage.from('avatars').remove([profile.avatar_path]);
    }
    const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', me.id);
    if (error) throw error;
    await loadMyProfile();
    renderSettings();
    toast('Foto profil dihapus.', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function saveProfile() {
  try {
    const display_name = $('setting-display-name').value.trim(); const bio = $('setting-bio').value.trim(); if (!display_name) throw new Error('Nama tampilan wajib diisi.');
    let avatar_path = profile.avatar_path; const file = $('setting-avatar-file').files[0];
    if (file) { if (!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)) throw new Error('Format foto harus JPG, PNG, WebP, atau AVIF.'); if (file.size > 5 * 1024 * 1024) throw new Error('Foto maksimal 5 MB.'); const path = `${me.id}/avatar-${Date.now()}.${file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : file.type === 'image/avif' ? 'avif' : 'jpg'}`; const { error: upError } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type }); if (upError) throw upError; avatar_path = path; }
    const { error } = await supabase.from('profiles').update({ display_name, bio, avatar_path }).eq('id', me.id); if (error) throw error;
    await loadMyProfile(); renderSettings(); toast('Profil diperbarui.', 'success');
  } catch (error) { toast(error.message, 'error'); }
}

async function createAccount(e) {
  const btn = e.currentTarget; setBusy(btn, true, 'Membuat akun…');
  try {
    const username = $('new-account-username').value.trim().toLowerCase(); const displayName = $('new-account-name').value.trim(); const password = $('new-account-password').value;
    const { data:{ session: current } } = await supabase.auth.getSession();
    const response = await fetch('/api/create-user', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${current.access_token}` }, body:JSON.stringify({ username, displayName, password }) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Gagal membuat akun.');
    $('new-account-username').value = ''; $('new-account-name').value = ''; $('new-account-password').value = ''; toast(`Akun @${result.user.username} berhasil dibuat.`, 'success');
    await loadOwnerAccountList();
  } catch (error) { toast(error.message, 'error'); } finally { setBusy(btn, false); }
}

/* ============================================================================
   MENU AKSI PESAN
   ============================================================================ */
async function toggleReaction(messageId, emoji) {
  if (String(messageId).startsWith('pending-')) return;
  const existing = currentMessages.length ? await supabase.from('message_reactions').select('id').eq('message_id', messageId).eq('user_id', me.id).eq('emoji', emoji).maybeSingle() : { data: null };
  if (existing.data?.id) { const { error } = await supabase.from('message_reactions').delete().eq('id', existing.data.id); if (error) toast(error.message, 'error'); }
  else { const { error } = await supabase.from('message_reactions').insert({ message_id: messageId, user_id: me.id, emoji }); if (error) toast(error.message, 'error'); }
  await renderMessages(false, true);
}

function messageActionMenu(messageId, x, y) {
  const msg = currentMessages.find(m => m.id === messageId); if (!msg) return;
  document.querySelector('.message-menu')?.remove();
  const menu = document.createElement('div');
  menu.className = 'message-menu';
  menu.style.left = `${Math.max(12, Math.min(x, window.innerWidth - 215))}px`;
  menu.style.top = `${Math.max(12, Math.min(y, window.innerHeight - 290))}px`;

  const parsedStatus = parseStatusReply(msg.body);
  const rawText = parsedStatus ? parsedStatus.text : (msg.body || msg.caption || '');
  const canCopy = Boolean(rawText && !msg.deleted_at);
  const isPending = Boolean(msg._pending);

  menu.innerHTML = `
    ${!isPending ? `<div class="emoji-picker">${['❤️','😂','😮','😢','👍','🔥'].map(e => `<button data-menu-emoji="${e}">${e}</button>`).join('')}</div>` : ''}
    ${!isPending ? '<button data-action="reply">Balas</button>' : ''}
    ${canCopy ? '<button data-action="copy">Salin teks</button>' : ''}
    ${!isPending && msg.sender_id === me.id && !msg.deleted_at && msg.kind === 'text' ? '<button data-action="edit">Edit pesan</button>' : ''}
    ${msg.sender_id === me.id && !msg.deleted_at ? '<button data-action="delete">Hapus</button>' : ''}
  `;
  document.body.appendChild(menu);

  menu.querySelectorAll('[data-menu-emoji]').forEach(btn => btn.addEventListener('click', async () => {
    await toggleReaction(msg.id, btn.dataset.menuEmoji);
    menu.remove();
  }));
  menu.querySelector('[data-action="reply"]')?.addEventListener('click', () => { setReply(msg.id); menu.remove(); });
  menu.querySelector('[data-action="copy"]')?.addEventListener('click', async () => {
    menu.remove();
    try {
      await navigator.clipboard.writeText(rawText);
      toast('Teks disalin.', 'success');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = rawText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      toast('Teks disalin.', 'success');
    }
  });
  menu.querySelector('[data-action="edit"]')?.addEventListener('click', () => { menu.remove(); editMessage(msg); });
  menu.querySelector('[data-action="delete"]')?.addEventListener('click', () => { menu.remove(); deleteMessage(msg); });
  setTimeout(() => document.addEventListener('pointerdown', function outside(e) { if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('pointerdown', outside); } }, { once: true }), 0);
}

function editMessage(msg) {
  if (msg.kind !== 'text') return toast('Hanya pesan teks yang bisa diedit.');
  openModal('Edit pesan', `<div class="modal-form"><textarea id="edit-message-value" class="field-textarea" maxlength="4000">${escapeHtml(msg.body)}</textarea><div class="modal-actions"><button class="btn secondary" data-close-modal>Batal</button><button id="save-edit-message" class="btn primary">Simpan</button></div></div>`);
  $('save-edit-message').addEventListener('click', async () => { const body = $('edit-message-value').value.trim(); if (!body) return toast('Pesan tidak boleh kosong.', 'error'); const { error } = await supabase.from('messages').update({ body, edited_at: new Date().toISOString() }).eq('id', msg.id).eq('sender_id', me.id); if (error) toast(error.message, 'error'); else { closeModal(); toast('Pesan diedit.'); await renderMessages(false, true); } });
}
async function deleteMessage(msg) {
  if (msg._pending) {
    pendingMessages = pendingMessages.filter(p => p.id !== msg.id);
    await renderMessages(false, true);
    toast('Pesan tertunda dibatalkan.');
    return;
  }
  if (!confirm('Hapus pesan ini untuk semua orang?')) return;
  const { error } = await supabase.from('messages').update({ deleted_at: new Date().toISOString(), body: '', caption: '' }).eq('id', msg.id).eq('sender_id', me.id);
  if (error) toast(error.message, 'error'); else { toast('Pesan dihapus.'); await renderMessages(false, true); }
}

function bindReplySwipe() {
  const list = $('chat-message-list'); let start = null;
  list.addEventListener('pointerdown', e => { const row = e.target.closest('.message-row'); if (!row) return; start = { id: row.dataset.messageId, x: e.clientX, y: e.clientY, t: Date.now() }; });
  list.addEventListener('pointerup', e => { if (!start) return; const dx = e.clientX - start.x; const dy = e.clientY - start.y; if (dx > 65 && Math.abs(dy) < 45 && Date.now() - start.t < 700) setReply(start.id); start = null; });
  list.addEventListener('pointercancel', () => start = null);
  list.addEventListener('contextmenu', e => { const row = e.target.closest('.message-row'); if (!row) return; e.preventDefault(); messageActionMenu(row.dataset.messageId, e.clientX, e.clientY); });
  let holdTimer = null;
  list.addEventListener('touchstart', e => { const row = e.target.closest('.message-row'); if (!row) return; const touch = e.touches[0]; holdTimer = setTimeout(() => messageActionMenu(row.dataset.messageId, touch.clientX, touch.clientY), 460); }, { passive: true });
  ['touchend','touchmove','touchcancel'].forEach(evt => list.addEventListener(evt, () => clearTimeout(holdTimer), { passive: true }));
}

/* ============================================================================
   CALL, VIDEOCALL & BERBAGI LAYAR (SCREEN SHARE)
   ============================================================================ */
function ensureScreenShareButton() {
  if ($('share-screen-call')) return;
  const flipBtn = $('flip-camera');
  if (!flipBtn) return;

  const shareBtn = document.createElement('button');
  shareBtn.type = 'button';
  shareBtn.id = 'share-screen-call';
  shareBtn.className = flipBtn.className;
  shareBtn.innerHTML = SVG_SCREEN;
  shareBtn.title = 'Berbagi Layar';
  shareBtn.setAttribute('aria-label', 'Berbagi Layar');
  flipBtn.insertAdjacentElement('afterend', shareBtn);

  shareBtn.addEventListener('click', toggleScreenShare);
}

function secureMediaCheck() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Mikrofon dan kamera memerlukan HTTPS yang valid. Buka aplikasi dari URL https:// Vercel.');
  }
}

async function acquireCameraStream(preferredFacing = 'user', preferDeviceId = null) {
  const attempts = [];
  if (preferDeviceId) {
    attempts.push({ video: { deviceId: { exact: preferDeviceId } }, audio: false });
  }
  attempts.push(
    { video: { facingMode: { exact: preferredFacing } }, audio: false },
    { video: { facingMode: preferredFacing }, audio: false },
    { video: true, audio: false }
  );
  let lastError = null;
  for (const constraints of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Kamera tidak tersedia di perangkat ini.');
}

function updateCallControlStates() {
  if (!activeCall) return;
  ensureScreenShareButton();
  const audioTrack = activeCall.localStream?.getAudioTracks()[0];
  const videoTrack = activeCall.localStream?.getVideoTracks()[0];
  const muted = !audioTrack || !audioTrack.enabled;
  const isSharing = Boolean(activeCall.screenSharing);
  const camOn = Boolean(videoTrack && videoTrack.enabled && activeCall.cameraEnabled && !isSharing);

  $('mute-call').classList.toggle('active', muted);
  $('camera-call').classList.toggle('active', !camOn && !isSharing);
  $('flip-camera').disabled = !camOn;
  $('flip-camera').style.opacity = camOn ? '1' : '0.45';
  $('share-screen-call')?.classList.toggle('active', isSharing);

  $('local-video').classList.toggle('hidden', !videoTrack || (!activeCall.cameraEnabled && !isSharing));
  $('remote-video').classList.toggle('hidden', activeCall.kind !== 'video' && !activeCall.remoteStream?.getVideoTracks().length);

  syncFloatingCallView();
}

function syncFloatingCallView() {
  if (!activeCall) return;
  const floatingVideo = $('floating-video');
  const floatingFallback = $('floating-call-fallback');
  const remoteVidTracks = activeCall.remoteStream?.getVideoTracks().filter(t => t.readyState === 'live') || [];
  const localVidTracks = activeCall.localStream?.getVideoTracks().filter(t => t.enabled && t.readyState === 'live') || [];

  if (remoteVidTracks.length) {
    floatingVideo.srcObject = activeCall.remoteStream;
    floatingVideo.classList.remove('hidden');
    floatingFallback.classList.add('hidden');
  } else if (localVidTracks.length && (activeCall.cameraEnabled || activeCall.screenSharing)) {
    floatingVideo.srcObject = activeCall.localStream;
    floatingVideo.classList.remove('hidden');
    floatingFallback.classList.add('hidden');
  } else {
    floatingVideo.srcObject = null;
    floatingVideo.classList.add('hidden');
    floatingFallback.classList.remove('hidden');
  }
}

async function stopScreenShare(restoreCamera = true) {
  if (!activeCall) return;
  const screenTrack = activeCall.screenTrack;
  activeCall.screenSharing = false;
  activeCall.screenTrack = null;

  if (screenTrack) {
    try { screenTrack.onended = null; screenTrack.stop(); } catch {}
    try { activeCall.localStream?.removeTrack(screenTrack); } catch {}
  }

  const sender = activeCall.pc?.getSenders().find(s => s.track?.kind === 'video' || (s.track === null && activeCall.kind === 'video'));

  if (restoreCamera && activeCall.cameraEnabled) {
    try {
      const camStream = await acquireCameraStream(activeCall.facingMode || 'user');
      const camTrack = camStream.getVideoTracks()[0];
      if (camTrack) {
        activeCall.localStream.addTrack(camTrack);
        if (sender) await sender.replaceTrack(camTrack);
        else activeCall.pc?.addTrack(camTrack, activeCall.localStream);
        $('local-video').srcObject = activeCall.localStream;
      }
    } catch {
      if (sender) await sender.replaceTrack(null);
    }
  } else if (sender) {
    await sender.replaceTrack(null);
  }

  updateCallControlStates();
}

async function toggleScreenShare() {
  if (!activeCall) return;
  if (activeCall.screenSharing) {
    await stopScreenShare(true);
    toast('Berbagi layar dihentikan.');
    return;
  }

  try {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      throw new Error('Perangkat atau browser ini tidak mendukung berbagi layar (getDisplayMedia).');
    }

    const displayStream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 24, max: 30 } },
      audio: false
    });
    const screenTrack = displayStream.getVideoTracks()[0];
    if (!screenTrack) throw new Error('Track layar tidak ditemukan.');

    for (const oldCam of (activeCall.localStream?.getVideoTracks() || [])) {
      activeCall.localStream.removeTrack(oldCam);
      try { oldCam.stop(); } catch {}
    }

    activeCall.screenTrack = screenTrack;
    activeCall.screenSharing = true;
    activeCall.kind = 'video';
    activeCall.cameraEnabled = true;
    activeCall.localStream.addTrack(screenTrack);
    $('local-video').srcObject = activeCall.localStream;

    const videoSender = activeCall.pc?.getSenders().find(s => s.track?.kind === 'video');
    if (videoSender) {
      await videoSender.replaceTrack(screenTrack);
    } else if (activeCall.pc) {
      activeCall.pc.addTrack(screenTrack, activeCall.localStream);
      const offer = await activeCall.pc.createOffer();
      await activeCall.pc.setLocalDescription(offer);
      await sendCallSignal('offer', offer);
    }

    screenTrack.onended = () => {
      if (activeCall?.screenSharing) {
        stopScreenShare(true).then(() => toast('Berbagi layar selesai.'));
      }
    };

    updateCallControlStates();
    toast('Berbagi layar aktif.', 'success');
  } catch (err) {
    toast(err.message || 'Gagal memulai berbagi layar.', 'error');
  }
}

async function acquireCallLocalMedia(callKind) {
  const rawAudioStream = await navigator.mediaDevices.getUserMedia({
    audio: RAW_MIC_CONSTRAINTS,
    video: false
  });
  const micPipeline = createCleanMicPipeline(rawAudioStream);
  const combinedStream = new MediaStream();
  micPipeline.stream.getAudioTracks().forEach(t => combinedStream.addTrack(t));

  if (callKind === 'video') {
    try {
      const camStream = await acquireCameraStream('user');
      camStream.getVideoTracks().forEach(t => combinedStream.addTrack(t));
    } catch (camErr) {
      micPipeline.cleanup();
      throw camErr;
    }
  }

  return { localStream: combinedStream, micPipeline };
}

async function startCall(friend, kind) {
  if (!friend) return;
  if (blockedIds.has(friend.id)) return toast('Buka blokir pengguna ini dulu sebelum menelepon.', 'error');
  const callKind = kind === 'video' ? 'video' : 'voice';
  let acquired = null;
  try {
    secureMediaCheck();
    acquired = await acquireCallLocalMedia(callKind);
    const { data: call, error } = await supabase
      .from('calls')
      .insert({ caller_id: me.id, callee_id: friend.id, kind: callKind, status: 'ringing' })
      .select()
      .single();
    if (error) throw error;
    activeCall = {
      id: call.id,
      peer: friend,
      kind: callKind,
      role: 'caller',
      localStream: acquired.localStream,
      micPipeline: acquired.micPipeline,
      remoteStream: null,
      pc: null,
      channel: null,
      remoteCandidates: [],
      startedAt: null,
      facingMode: 'user',
      cameraEnabled: callKind === 'video',
      screenSharing: false,
      screenTrack: null
    };
    await prepareCallUi(friend, callKind, 'Memanggil…');
    await setupPeerConnection();
    await subscribeCallSignals();
    const offer = await activeCall.pc.createOffer();
    await activeCall.pc.setLocalDescription(offer);
    await sendCallSignal('offer', offer);
    toast('Memanggil teman…');
  } catch (error) {
    acquired?.micPipeline?.cleanup();
    acquired?.localStream?.getTracks().forEach(t => t.stop());
    toast(error.message || 'Panggilan gagal dimulai.', 'error');
    await closeActiveCall(true);
  }
}

async function showIncomingCall(call) {
  const friend = friends.find(f => f.id === call.caller_id); if (!friend) return;
  const isVideo = call.kind === 'video';
  incomingCall = { call, friend };
  $('incoming-name').textContent = friend.display_name;
  $('incoming-kind').textContent = isVideo ? 'Video call' : 'Voice call';
  $('incoming-call').classList.remove('hidden');

  await showSystemCallNotification(friend, call);

  $('accept-call').onclick = () => acceptIncomingCall();
  $('decline-call').onclick = async () => {
    stopCallRingtone();
    await supabase.from('calls').update({ status: 'rejected', ended_at: new Date().toISOString() }).eq('id', call.id);
    $('incoming-call').classList.add('hidden');
    incomingCall = null;
  };
}

async function acceptIncomingCall() {
  if (!incomingCall) return;
  stopCallRingtone();
  const { call, friend } = incomingCall;
  const callKind = call.kind === 'video' ? 'video' : 'voice';
  let acquired = null;
  try {
    secureMediaCheck();
    acquired = await acquireCallLocalMedia(callKind);
    activeCall = {
      id: call.id,
      peer: friend,
      kind: callKind,
      role: 'callee',
      localStream: acquired.localStream,
      micPipeline: acquired.micPipeline,
      remoteStream: null,
      pc: null,
      channel: null,
      remoteCandidates: [],
      startedAt: null,
      facingMode: 'user',
      cameraEnabled: callKind === 'video',
      screenSharing: false,
      screenTrack: null
    };
    $('incoming-call').classList.add('hidden'); incomingCall = null;
    await prepareCallUi(friend, callKind, 'Menghubungkan…');
    await setupPeerConnection();
    await subscribeCallSignals();
    let offer = null;
    const offerDeadline = Date.now() + 15000;
    while (!offer && Date.now() < offerDeadline) {
      const { data: offers, error: offerError } = await supabase.from('call_signals').select('payload').eq('call_id', call.id).eq('signal_type', 'offer').order('id', { ascending: true }).limit(1);
      if (offerError) throw offerError;
      offer = offers?.[0]?.payload || null;
      if (!offer) await new Promise(resolve => setTimeout(resolve, 450));
    }
    if (!offer) throw new Error('Panggilan belum siap. Minta teman menelepon ulang.');
    await activeCall.pc.setRemoteDescription(new RTCSessionDescription(offer));
    const { data: earlierSignals } = await supabase.from('call_signals').select('signal_type,payload,from_user').eq('call_id', call.id).eq('signal_type', 'ice').neq('from_user', me.id).order('id', { ascending: true });
    for (const item of (earlierSignals || [])) {
      try { await activeCall.pc.addIceCandidate(new RTCIceCandidate(item.payload)); } catch {}
    }
    await flushRemoteCandidates();
    const answer = await activeCall.pc.createAnswer();
    await activeCall.pc.setLocalDescription(answer);
    await sendCallSignal('answer', answer);
    await supabase.from('calls').update({ status: 'accepted', answered_at: new Date().toISOString() }).eq('id', call.id);
  } catch (error) {
    acquired?.micPipeline?.cleanup();
    acquired?.localStream?.getTracks().forEach(t => t.stop());
    toast(error.message, 'error');
    if (incomingCall?.call.id === call.id) {
      try { await supabase.from('calls').update({ status: 'rejected', ended_at: new Date().toISOString() }).eq('id', call.id); } catch {}
      $('incoming-call').classList.add('hidden'); incomingCall = null;
    }
    await closeActiveCall(true);
  }
}

async function prepareCallUi(friend, kind, statusText) {
  const avatarHtml = avatarMarkup(friend).replace(/^<span class="avatar">|<\/span>$/g, '');
  $('call-avatar').innerHTML = avatarHtml;
  $('call-avatar').className = 'avatar call-avatar';
  $('call-name').textContent = friend.display_name;
  $('call-status-text').textContent = statusText;
  $('call-timer').textContent = 'Memanggil…';

  $('floating-avatar').innerHTML = avatarHtml;
  $('floating-avatar').className = 'avatar';
  $('floating-name').textContent = friend.display_name;
  $('floating-timer').textContent = '00:00';

  $('call-overlay').classList.remove('hidden');
  $('floating-call').classList.add('hidden');
  $('local-video').srcObject = activeCall.localStream;
  updateCallControlStates();
}

async function setupPeerConnection() {
  const pc = new RTCPeerConnection({
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' }
    ]
  });
  activeCall.pc = pc;
  activeCall.localStream.getTracks().forEach(track => pc.addTrack(track, activeCall.localStream));

  pc.ontrack = e => {
    const stream = e.streams?.[0] || new MediaStream([e.track]);
    activeCall.remoteStream = stream;
    $('remote-video').srcObject = stream;
    const remoteAudio = $('remote-audio');
    remoteAudio.srcObject = stream;
    remoteAudio.volume = 1.0;
    remoteAudio.play().catch(() => {});
    if (e.track.kind === 'video') {
      activeCall.kind = 'video';
      $('remote-video').classList.remove('hidden');
    }
    updateCallControlStates();
  };

  pc.onicecandidate = e => {
    if (e.candidate) sendCallSignal('ice', e.candidate.toJSON()).catch(console.warn);
  };

  pc.onconnectionstatechange = () => {
    if (!activeCall) return;
    const state = pc.connectionState;
    $('call-status-text').textContent = state === 'connected' ? 'Terhubung' : state === 'connecting' ? 'Menghubungkan…' : state === 'failed' ? 'Koneksi gagal' : state === 'disconnected' ? 'Koneksi terputus' : state;
    if (state === 'connected' && !activeCall.startedAt) {
      activeCall.startedAt = Date.now();
      startCallTimer();
    }
    if (state === 'failed') toast('Koneksi gagal. Coba ulangi panggilan.', 'error');
  };
}

async function subscribeCallSignals() {
  const callId = activeCall.id;
  activeCall.channel = supabase.channel(`call-signal-${callId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals', filter: `call_id=eq.${callId}` }, payload => handleCallSignal(payload.new));
  await new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => { if (!done) { done = true; reject(new Error('Realtime signaling timeout. Coba ulangi panggilan.')); } }, 9000);
    activeCall.channel.subscribe(status => {
      if (status === 'SUBSCRIBED' && !done) { done = true; clearTimeout(timer); resolve(); }
      if (status === 'CHANNEL_ERROR' && !done) { done = true; clearTimeout(timer); reject(new Error('Realtime panggilan gagal tersambung.')); }
    });
  });
}

async function sendCallSignal(signalType, payload) {
  if (!activeCall) return;
  const { error } = await supabase.from('call_signals').insert({ call_id: activeCall.id, from_user: me.id, signal_type: signalType, payload });
  if (error) throw error;
}

async function handleCallSignal(signal) {
  if (!activeCall || !signal || signal.from_user === me.id) return;
  try {
    if (signal.signal_type === 'offer') {
      await activeCall.pc.setRemoteDescription(new RTCSessionDescription(signal.payload));
      await flushRemoteCandidates();
      const answer = await activeCall.pc.createAnswer();
      await activeCall.pc.setLocalDescription(answer);
      await sendCallSignal('answer', answer);
    } else if (signal.signal_type === 'answer') {
      if (activeCall.pc.signalingState === 'have-local-offer') {
        await activeCall.pc.setRemoteDescription(new RTCSessionDescription(signal.payload));
        await flushRemoteCandidates();
      }
    } else if (signal.signal_type === 'ice') {
      const candidate = new RTCIceCandidate(signal.payload);
      if (activeCall.pc.remoteDescription) await activeCall.pc.addIceCandidate(candidate);
      else activeCall.remoteCandidates.push(candidate);
    } else if (signal.signal_type === 'bye') {
      await closeActiveCall(true);
    }
  } catch (error) { console.warn('Call signal:', error); }
}

async function flushRemoteCandidates() {
  if (!activeCall?.pc?.remoteDescription) return;
  for (const candidate of activeCall.remoteCandidates.splice(0)) {
    try { await activeCall.pc.addIceCandidate(candidate); } catch {}
  }
}

function startCallTimer() {
  if (callDurationTimer) clearInterval(callDurationTimer);
  callDurationTimer = setInterval(() => {
    if (!activeCall?.startedAt) return;
    const s = Math.floor((Date.now() - activeCall.startedAt) / 1000);
    const formatted = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    $('call-timer').textContent = formatted;
    $('floating-timer').textContent = formatted;
  }, 1000);
}

async function toggleCallCamera() {
  if (!activeCall) return;
  if (activeCall.screenSharing) {
    await stopScreenShare(false);
  }
  try {
    const existingVideoTrack = activeCall.localStream?.getVideoTracks()[0];
    if (!existingVideoTrack || existingVideoTrack.readyState === 'ended') {
      secureMediaCheck();
      const camStream = await acquireCameraStream(activeCall.facingMode || 'user');
      const newTrack = camStream.getVideoTracks()[0];
      if (!newTrack) throw new Error('Kamera tidak ditemukan.');

      activeCall.localStream.addTrack(newTrack);
      activeCall.kind = 'video';
      activeCall.cameraEnabled = true;
      $('local-video').srcObject = activeCall.localStream;

      const videoSender = activeCall.pc.getSenders().find(s => s.track?.kind === 'video');
      if (videoSender) {
        await videoSender.replaceTrack(newTrack);
      } else {
        activeCall.pc.addTrack(newTrack, activeCall.localStream);
        const offer = await activeCall.pc.createOffer();
        await activeCall.pc.setLocalDescription(offer);
        await sendCallSignal('offer', offer);
      }
      updateCallControlStates();
      toast('Kamera dinyalakan.', 'success');
      return;
    }

    activeCall.cameraEnabled = !activeCall.cameraEnabled;
    existingVideoTrack.enabled = activeCall.cameraEnabled;
    updateCallControlStates();
    toast(activeCall.cameraEnabled ? 'Kamera aktif.' : 'Kamera dimatikan.');
  } catch (err) {
    toast(err.message || 'Gagal mengatur kamera.', 'error');
  }
}

async function flipCallCamera() {
  if (!activeCall || activeCall.screenSharing) return;
  const oldTrack = activeCall.localStream?.getVideoTracks()[0];
  if (!oldTrack || !activeCall.cameraEnabled) {
    return toast('Nyalakan kamera terlebih dahulu.');
  }
  const previousFacing = activeCall.facingMode || 'user';
  const nextFacing = previousFacing === 'user' ? 'environment' : 'user';

  try {
    let targetDeviceId = null;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter(d => d.kind === 'videoinput');
      if (videoInputs.length > 1) {
        const currentDeviceId = oldTrack.getSettings?.().deviceId;
        const otherCam = videoInputs.find(d => d.deviceId && d.deviceId !== currentDeviceId);
        if (otherCam) targetDeviceId = otherCam.deviceId;
      }
    } catch {}

    activeCall.localStream.removeTrack(oldTrack);
    oldTrack.stop();

    const newStream = await acquireCameraStream(nextFacing, targetDeviceId);
    const nextTrack = newStream.getVideoTracks()[0];
    if (!nextTrack) throw new Error('Kamera pengganti tidak ditemukan.');

    activeCall.facingMode = nextFacing;
    activeCall.localStream.addTrack(nextTrack);

    const sender = activeCall.pc?.getSenders().find(s => s.track?.kind === 'video' || s.track === null);
    if (sender) {
      await sender.replaceTrack(nextTrack);
    }
    $('local-video').srcObject = activeCall.localStream;
    updateCallControlStates();
    toast(nextFacing === 'environment' ? 'Kamera belakang aktif.' : 'Kamera depan aktif.');
  } catch {
    try {
      const fallbackStream = await acquireCameraStream(previousFacing);
      const fallbackTrack = fallbackStream.getVideoTracks()[0];
      if (fallbackTrack) {
        activeCall.localStream.addTrack(fallbackTrack);
        const sender = activeCall.pc?.getSenders().find(s => s.track?.kind === 'video' || s.track === null);
        if (sender) await sender.replaceTrack(fallbackTrack);
        $('local-video').srcObject = activeCall.localStream;
        updateCallControlStates();
      }
    } catch {}
    toast('Perangkat ini hanya memiliki 1 kamera atau gagal beralih kamera.', 'error');
  }
}

function setupFloatingCallDrag() {
  const box = $('floating-call');
  const handle = $('floating-call-drag');
  let dragging = false;
  let moved = false;
  let startX = 0, startY = 0, origLeft = 0, origTop = 0;

  handle.addEventListener('pointerdown', (e) => {
    dragging = true;
    moved = false;
    const rect = box.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    origLeft = rect.left;
    origTop = rect.top;
    box.style.right = 'auto';
    box.style.bottom = 'auto';
    box.style.left = `${origLeft}px`;
    box.style.top = `${origTop}px`;
    handle.setPointerCapture(e.pointerId);
  });

  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
    const maxLeft = window.innerWidth - box.offsetWidth - 8;
    const maxTop = window.innerHeight - box.offsetHeight - 8;
    const nextLeft = Math.max(8, Math.min(maxLeft, origLeft + dx));
    const nextTop = Math.max(8, Math.min(maxTop, origTop + dy));
    box.style.left = `${nextLeft}px`;
    box.style.top = `${nextTop}px`;
  });

  handle.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    try { handle.releasePointerCapture(e.pointerId); } catch {}
    if (!moved) {
      $('call-overlay').classList.remove('hidden');
      $('floating-call').classList.add('hidden');
    }
  });
}

async function closeActiveCall(remote = false) {
  stopCallRingtone();
  if (callDurationTimer) clearInterval(callDurationTimer); callDurationTimer = null;
  if (activeCall) {
    const call = activeCall;
    try { call.screenTrack?.stop(); } catch {}
    if (!remote) {
      try { await supabase.from('call_signals').insert({ call_id: call.id, from_user: me.id, signal_type: 'bye', payload: {} }); } catch {}
      try { await supabase.from('calls').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', call.id); } catch {}
    }
    activeCall = null;
    try { call.pc?.close(); } catch {}
    call.micPipeline?.cleanup();
    call.localStream?.getTracks().forEach(t => t.stop());
    if (call.channel) await supabase.removeChannel(call.channel);
  }
  $('call-overlay').classList.add('hidden');
  $('floating-call').classList.add('hidden');
  $('remote-video').srcObject = null;
  $('local-video').srcObject = null;
  $('remote-audio').srcObject = null;
  $('floating-video').srcObject = null;
}

window.addEventListener('beforeunload', () => {
  if (activeCall) {
    try { activeCall.screenTrack?.stop(); } catch {}
    try { activeCall.micPipeline?.cleanup(); } catch {}
    try { activeCall.localStream?.getTracks().forEach(t => t.stop()); } catch {}
  }
});

/* ============================================================================
   VOICE NOTE (VN) RECORDING DENGAN NOISE GATE
   ============================================================================ */
function pickSupportedAudioMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg'
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {}
  }
  return '';
}

function stopRecordingUi() {
  if (recordingTimer) clearInterval(recordingTimer);
  recordingTimer = null;
  $('recording-bar').classList.add('hidden');
  $('record-button').innerHTML = SVG_MIC;
  $('record-button').classList.remove('recording');
}

async function toggleRecording() {
  if (recorder && recorder.state === 'recording') {
    recordingCanceled = false;
    recorder.stop();
    return;
  }
  try {
    secureMediaCheck();
    const rawStream = await navigator.mediaDevices.getUserMedia({ audio: RAW_MIC_CONSTRAINTS });
    recordingMicPipeline = createCleanMicPipeline(rawStream);
    recordingChunks = [];
    recordingCanceled = false;

    const preferredMime = pickSupportedAudioMime();
    const options = { audioBitsPerSecond: 64000 };
    if (preferredMime) options.mimeType = preferredMime;
    recorder = new MediaRecorder(recordingMicPipeline.stream, options);

    recorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) recordingChunks.push(e.data);
    };

    recorder.onstop = async () => {
      recordingMicPipeline?.cleanup();
      recordingMicPipeline = null;
      const wasCanceled = recordingCanceled;
      const rawMime = recorder?.mimeType || preferredMime || 'audio/webm';
      const cleanMime = rawMime.split(';')[0].trim() || 'audio/webm';
      const chunks = [...recordingChunks];
      recordingChunks = [];
      recorder = null;
      stopRecordingUi();

      if (wasCanceled || !chunks.length) return;
      const blob = new Blob(chunks, { type: cleanMime });
      if (blob.size < 200) {
        toast('Rekaman terlalu singkat atau kosong.', 'error');
        return;
      }
      const ext = cleanMime.includes('mp4') || cleanMime.includes('aac') ? 'm4a' : cleanMime.includes('ogg') ? 'ogg' : 'webm';
      const file = new File([blob], `vn-${Date.now()}.${ext}`, { type: cleanMime });
      try {
        await uploadChatFile(file, 'audio');
        toast('Voice note terkirim.', 'success');
      } catch (err) {
        toast(err.message || 'Gagal mengirim voice note.', 'error');
      }
    };

    recorder.start(250);
    recordingStartedAt = Date.now();
    $('recording-bar').classList.remove('hidden');
    $('recording-timer').textContent = 'Merekam VN 00:00';
    $('record-button').innerHTML = SVG_SEND;
    $('record-button').classList.add('recording');

    recordingTimer = setInterval(() => {
      const s = Math.floor((Date.now() - recordingStartedAt) / 1000);
      $('recording-timer').textContent = `Merekam VN ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }, 500);
  } catch (error) {
    recordingMicPipeline?.cleanup();
    recordingMicPipeline = null;
    stopRecordingUi();
    toast(error.message || 'Izin mikrofon ditolak.', 'error');
  }
}

/* ============================================================================
   EVENT LISTENERS
   ============================================================================ */
function bindEvents() {
  ensureResponsiveThemeStyles();
  setupViewportSync();
  setupBackNavigationGuard();
  setupFloatingCallDrag();
  setupSplitAttachButtons();
  ensureScreenShareButton();
  bindWaStatusEvents();

  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('message', async (event) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === 'BACKGROUND_REPLY_SENT') {
        if (currentChat?.id === msg.senderId) renderMessages(true, false).catch(() => {});
        renderChatList().catch(() => {});
        return;
      }
      if (msg.type !== 'NOTIFICATION_ACTION') return;
      const { action, replyText, data } = msg;
      if (action === 'reply' && replyText && data?.senderId) {
        try {
          const { data: convId } = await supabase.rpc('get_or_create_conversation', { other_user: data.senderId });
          if (convId) {
            await supabase.from('messages').insert({
              conversation_id: convId,
              sender_id: me.id,
              kind: 'text',
              body: replyText
            });
            if (currentChat?.id === data.senderId) renderMessages(true, false).catch(() => {});
            renderChatList().catch(() => {});
          }
        } catch {}
      } else if (action === 'accept_call' && incomingCall && incomingCall.call.id === data?.callId) {
        acceptIncomingCall();
      } else if (action === 'decline_call' && incomingCall && incomingCall.call.id === data?.callId) {
        $('decline-call').click();
      } else if (data?.senderId) {
        openChat(data.senderId);
      }
    });
  }

  $('login-form').addEventListener('submit', async e => {
    e.preventDefault(); const button = $('login-submit'); setBusy(button, true, 'Masuk…');
    try { await login($('login-username').value, $('login-password').value); toast('Selamat datang kembali.', 'success'); }
    catch (error) { toast(error.message, 'error'); } finally { setBusy(button, false); }
  });

  document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => btn.dataset.view === 'music' ? openMusicDashboard() : setView(btn.dataset.view)));
  setupMusicDashboard();
  $('my-avatar-button').addEventListener('click', () => setView('settings'));
  $('requests-button').addEventListener('click', showFriendRequests);
  $('new-friend-button').addEventListener('click', openFindFriends);
  $('add-status-button').addEventListener('click', createStatus);
  $('add-status-button-2').addEventListener('click', createStatus);

  $('global-search').addEventListener('input', e => {
    const q = e.target.value; $('clear-search').classList.toggle('hidden', !q);
    clearTimeout(searchTimer);
    if (!q.trim()) { $('search-results').classList.add('hidden'); return; }
    $('search-results').classList.remove('hidden');
    searchTimer = setTimeout(() => searchUsers(q, $('search-results')), 250);
  });
  $('clear-search').addEventListener('click', () => { $('global-search').value = ''; $('clear-search').classList.add('hidden'); $('search-results').classList.add('hidden'); });

  $('chat-back').addEventListener('click', () => { if (currentChat) history.back(); else { leaveChatScreen(); } });
  $('chat-profile-button').addEventListener('click', async () => {
    if (!currentChat) return;
    const { data } = await supabase.rpc('search_users', { search_text: currentChat.username });
    const person = (data || []).find(p => p.id === currentChat.id) || { ...currentChat, friend_state: 'friend' };
    showPublicProfile(person);
  });
  $('chat-menu-button').addEventListener('click', openInChatMenu);

  $('in-chat-search-input').addEventListener('input', e => {
    inChatSearchQuery = e.target.value.trim();
    renderMessages(false, true);
  });
  $('in-chat-search-close').addEventListener('click', () => {
    inChatSearchQuery = '';
    $('in-chat-search-input').value = '';
    $('in-chat-search-bar').classList.add('hidden');
    renderMessages(false, true);
  });

  $('reply-bar-jump').addEventListener('click', () => {
    if (replyTarget?.id) jumpToMessage(replyTarget.id);
  });
  $('cancel-reply').addEventListener('click', () => { replyTarget = null; $('reply-bar').classList.add('hidden'); });
  $('cancel-recording').addEventListener('click', () => { if (recorder && recorder.state === 'recording') { recordingCanceled = true; recorder.stop(); } });

  $('message-input').addEventListener('focus', () => closeStickerDrawer());
  $('message-input').addEventListener('input', e => {
    const el = e.target;
    el.style.height = '40px';
    el.style.height = `${Math.min(el.scrollHeight, 110)}px`;
    if (el.value.trim()) sendTypingSignal();
  });
  $('message-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('composer').requestSubmit(); }
  });
  $('composer').querySelector('button[type="submit"]')?.addEventListener('pointerdown', e => {
    e.preventDefault();
  });
  $('composer').addEventListener('submit', async e => {
    e.preventDefault();
    const body = $('message-input').value.trim();
    if (!body) {
      $('message-input').focus({ preventScroll: true });
      return;
    }
    try { await sendMessage({ body, kind:'text', reply_to:replyTarget?.id || null }); }
    catch (error) { toast(error.message, 'error'); }
  });

  $('sticker-button').addEventListener('pointerdown', e => e.preventDefault());
  $('sticker-button').addEventListener('click', openStickerPicker);
  $('record-button').addEventListener('click', toggleRecording);

  $('voice-call-button').addEventListener('click', () => startCall(currentChat, 'voice'));
  $('video-call-button').addEventListener('click', () => startCall(currentChat, 'video'));

  $('mute-call').addEventListener('click', () => {
    if (!activeCall) return;
    const track = activeCall.localStream?.getAudioTracks()[0];
    if (track) track.enabled = !track.enabled;
    updateCallControlStates();
  });
  $('camera-call').addEventListener('click', toggleCallCamera);
  $('flip-camera').addEventListener('click', flipCallCamera);
  $('end-call').addEventListener('click', () => closeActiveCall(false));

  $('minimize-call').addEventListener('click', () => {
    if (!activeCall) return;
    $('call-overlay').classList.add('hidden');
    $('floating-call').classList.remove('hidden');
    syncFloatingCallView();
  });
  $('restore-call').addEventListener('click', () => {
    if (!activeCall) return;
    $('floating-call').classList.add('hidden');
    $('call-overlay').classList.remove('hidden');
  });
  $('floating-end-call').addEventListener('click', () => closeActiveCall(false));

  $('lightbox-close').addEventListener('click', closeLightbox);

  $('call-select-all').addEventListener('click', () => {
    if (selectedCallIds.size === callRowsCache.length) {
      exitCallSelectMode();
    } else {
      selectedCallIds = new Set(callRowsCache.map(c => c.id));
      updateCallSelectToolbar();
      renderCallHistoryRows();
    }
  });
  $('call-delete-selected').addEventListener('click', async () => {
    if (!selectedCallIds.size) return;
    if (!confirm(`Hapus ${selectedCallIds.size} riwayat panggilan terpilih?`)) return;
    const ids = [...selectedCallIds];
    const { error } = await supabase.from('calls').delete().in('id', ids);
    if (error) {
      toast('Gagal menghapus riwayat di server.', 'error');
      return;
    }
    callRowsCache = callRowsCache.filter(c => !selectedCallIds.has(c.id));
    exitCallSelectMode();
    toast('Riwayat panggilan dihapus.', 'success');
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
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js?v=6.2.0').catch(() => {});
    }
    const { data:{ session: current } } = await supabase.auth.getSession();
    if (current?.user) { session = current; me = current.user; await loadMyProfile(); await startApplication(); }
    else showScreen('login');
  } catch (error) {
    showScreen('login');
    toast(error.message || 'Gagal memuat konfigurasi aplikasi.', 'error');
  }
}

boot();
