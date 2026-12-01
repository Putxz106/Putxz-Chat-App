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

let supabase;
let session;
let me;
let profile;
let friends = [];
let currentChat = null;
let currentConversationId = null;
let messageChannel = null;
let typingChannel = null;
let typingHideTimer = null;
let friendChannel = null;
let callInboxChannel = null;
let currentMessages = [];
let replyTarget = null;
let recorder = null;
let recordingStream = null;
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
let lastTypingAt = 0;
let statusViewerState = null;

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

function setupViewportSync() {
  const sync = () => {
    const vv = window.visualViewport;
    const h = vv ? vv.height : window.innerHeight;
    const t = vv ? vv.offsetTop : 0;
    document.documentElement.style.setProperty('--vvh', `${Math.round(h)}px`);
    document.documentElement.style.setProperty('--vvt', `${Math.round(t)}px`);
    if (currentChat && !$('chat-screen').classList.contains('hidden')) {
      requestAnimationFrame(() => scrollMessagesToBottom(false));
    }
  };
  sync();
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', sync);
    window.visualViewport.addEventListener('scroll', sync);
  }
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
  document.querySelectorAll('.view').forEach(section => section.classList.toggle('active-view', section.id === `view-${view}`));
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
  const kindText = { image:'📷 Foto', video:'🎬 Video', audio:'🎙 Voice note', file:'📎 File', sticker:'☺ Stiker' };
  const statusPrefixMatch = (message.body || '').match(/^\[STATUS_REPLY:([^\]]+)\]\n([\s\S]*)$/);
  if (statusPrefixMatch) return `Balasan status: ${statusPrefixMatch[2]}`;
  return message.body || message.caption || kindText[message.kind] || 'Pesan';
}

function detectMediaKindAndMime(file) {
  const rawType = (file?.type || '').split(';')[0].trim().toLowerCase();
  const name = (file?.name || '').toLowerCase();
  if (rawType.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|avif|heic|heif)$/.test(name)) {
    const ext = name.split('.').pop();
    const fallbackMime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'gif' ? 'image/gif' : 'image/jpeg';
    return { kind: 'image', contentType: rawType || fallbackMime };
  }
  if (rawType.startsWith('video/') || /\.(mp4|mov|m4v|webm|3gp|3gpp|mkv|avi|mpeg|mpg)$/.test(name)) {
    const ext = name.split('.').pop();
    const fallbackMime = ext === 'webm' ? 'video/webm' : ext === 'mov' ? 'video/quicktime' : ext === '3gp' ? 'video/3gpp' : 'video/mp4';
    return { kind: 'video', contentType: rawType || fallbackMime };
  }
  if (rawType.startsWith('audio/') || /\.(mp3|m4a|ogg|opus|wav|aac|webm)$/.test(name)) {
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
  await loadFriendRequests();
  await refreshStoriesStrip();
  await renderChatList();
  await loadStickers();
  startHeartbeat();
  subscribeFriendsAndCalls();
}
async function logout() {
  try { await writePresence(false); } catch {}
  stopHeartbeat();
  await closeActiveCall(true);
  await supabase.auth.signOut();
  session = null; me = null; profile = null; friends = [];
  if (friendChannel) await supabase.removeChannel(friendChannel);
  if (callInboxChannel) await supabase.removeChannel(callInboxChannel);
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
      if (payload.new?.status === 'ringing' && !activeCall && !incomingCall) showIncomingCall(payload.new);
    })
    .on('postgres_changes', { event:'UPDATE', schema:'public', table:'calls', filter:`callee_id=eq.${me.id}` }, payload => {
      if (incomingCall?.call.id === payload.new.id && payload.new.status !== 'ringing') {
        $('incoming-call').classList.add('hidden'); incomingCall = null;
      }
    })
    .on('postgres_changes', { event:'UPDATE', schema:'public', table:'calls', filter:`caller_id=eq.${me.id}` }, payload => {
      if (activeCall?.id === payload.new.id && ['rejected','ended','missed'].includes(payload.new.status)) closeActiveCall(true);
    })
    .subscribe();
}
async function writePresence(isActive) {
  if (!me || !supabase) return;
  const now = new Date();
  const nowIso = now.toISOString();
  const onlineUntil = isActive ? new Date(now.getTime() + 65000).toISOString() : nowIso;
  const { error } = await supabase.from('profiles').update({ last_seen_at: nowIso, online_until: onlineUntil }).eq('id', me.id);
  if (error) console.debug('Presence update:', error.message);
}
function startHeartbeat() {
  stopHeartbeat();
  const beat = async () => writePresence(document.visibilityState !== 'hidden');
  beat();
  heartbeatTimer = setInterval(async () => {
    await beat();
    try {
      await refreshFriends();
      if (currentChat) {
        const fresh = friends.find(f => f.id === currentChat.id);
        if (!fresh) {
          if (messageChannel) await supabase.removeChannel(messageChannel);
          if (typingChannel) await supabase.removeChannel(typingChannel);
          messageChannel = null; typingChannel = null; currentChat = null; currentConversationId = null;
          showScreen('app'); toast('Akses chat berakhir karena kalian tidak lagi berteman.', 'error');
        } else {
          currentChat = fresh;
          $('chat-presence').textContent = fresh.is_online ? 'Online' : lastSeenLabel(fresh.last_seen_at);
        }
      }
      if (activeView === 'chats') await renderChatList();
    } catch (e) { console.debug(e); }
  }, 25000);
  visibilityHandler = () => { writePresence(document.visibilityState !== 'hidden'); };
  pageHideHandler = () => { writePresence(false); };
  focusHandler = beat;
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

async function renderChatList() {
  const list = $('chat-list');
  if (!friends.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><strong>Belum ada teman</strong> Cari username temanmu, lalu kirim permintaan pertemanan.<br><button class="btn primary small" id="empty-find-friend" style="margin-top:14px">Cari teman</button></div>`;
    $('empty-find-friend')?.addEventListener('click', openFindFriends);
    return;
  }
  list.innerHTML = '<div class="loading-state">Memuat chat…</div>';
  const { data: conversations } = await supabase.from('conversations').select('id,user_one,user_two,updated_at').or(`user_one.eq.${me.id},user_two.eq.${me.id}`).order('updated_at', { ascending:false });
  const convs = conversations || [];
  const ids = convs.map(c => c.id);
  let lastMessages = [];
  if (ids.length) {
    const result = await supabase.from('messages').select('id,conversation_id,sender_id,kind,body,caption,created_at,deleted_at').in('conversation_id', ids).order('created_at', { ascending:false }).limit(500);
    lastMessages = result.data || [];
  }
  const lastByConversation = new Map();
  for (const msg of lastMessages) if (!lastByConversation.has(msg.conversation_id)) lastByConversation.set(msg.conversation_id, msg);
  const convByFriend = new Map();
  convs.forEach(c => convByFriend.set(c.user_one === me.id ? c.user_two : c.user_one, c));
  const ordered = [...friends].sort((a, b) => {
    const ca = convByFriend.get(a.id), cb = convByFriend.get(b.id);
    return new Date(cb?.updated_at || 0) - new Date(ca?.updated_at || 0) || a.display_name.localeCompare(b.display_name);
  });
  list.innerHTML = ordered.map((friend, index) => {
    const conversation = convByFriend.get(friend.id);
    const last = conversation ? lastByConversation.get(conversation.id) : null;
    const preview = last ? formatPreview(last) : 'Mulai percakapan';
    return `<button class="chat-row" data-friend-id="${friend.id}" style="animation-delay:${Math.min(index,8)*35}ms">
      ${avatarMarkup(friend)}${friend.is_online ? '<span class="online-dot"></span>' : ''}
      <span class="chat-info"><span class="chat-name-row"><strong>${escapeHtml(friend.display_name)}</strong><small class="chat-time">${last ? timeLabel(last.created_at) : ''}</small></span><span class="chat-preview">${escapeHtml(preview)}</span></span>
    </button>`;
  }).join('');
  list.querySelectorAll('[data-friend-id]').forEach(btn => btn.addEventListener('click', () => openChat(btn.dataset.friendId)));
}

async function openChat(friendId) {
  const friend = friends.find(f => f.id === friendId);
  if (!friend) return toast('Kalian harus berteman dulu.', 'error');
  try {
    const { data: conversationId, error } = await supabase.rpc('get_or_create_conversation', { other_user: friendId });
    if (error) throw error;
    currentChat = friend; currentConversationId = conversationId; replyTarget = null;
    $('chat-avatar').innerHTML = avatarMarkup(friend).replace(/^<span class="avatar">|<\/span>$/g, '');
    $('chat-avatar').className = 'avatar';
    $('chat-name').textContent = friend.display_name;
    $('chat-presence').textContent = friend.is_online ? 'Online' : lastSeenLabel(friend.last_seen_at);
    $('reply-bar').classList.add('hidden');
    $('message-input').value = '';
    await renderMessages(true);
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
    showScreen('chat');
    setTimeout(() => scrollMessagesToBottom(false), 80);
  } catch (error) { toast(error.message || 'Gagal membuka chat.', 'error'); }
}
function scrollMessagesToBottom(smooth = true) {
  const node = $('chat-message-list');
  if (!node) return;
  node.scrollTo({ top: node.scrollHeight, behavior: smooth ? 'smooth' : 'instant' });
}
async function getSignedMedia(path, bucket = 'chat-media') {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (error) { console.warn(error); return null; }
  return data.signedUrl;
}
async function renderMessages(scroll = true, preservePosition = false) {
  if (!currentConversationId) return;
  const node = $('chat-message-list');
  const atBottom = node.scrollHeight - node.scrollTop - node.clientHeight < 120;
  const { data, error } = await supabase.from('messages').select('id,conversation_id,sender_id,kind,body,caption,media_path,reply_to,edited_at,read_at,deleted_at,created_at').eq('conversation_id', currentConversationId).order('created_at', { ascending:true }).limit(250);
  if (error) { toast('Gagal memuat pesan: ' + error.message, 'error'); return; }
  currentMessages = data || [];
  const unreadIds = currentMessages.filter(m => m.sender_id !== me.id && !m.read_at && !m.deleted_at).map(m => m.id);
  if (unreadIds.length) {
    supabase.from('messages').update({ read_at:new Date().toISOString() }).in('id', unreadIds).then(({ error }) => { if (error) console.warn('Read receipt:', error); });
  }
  const messageIds = currentMessages.map(m => m.id);
  let reactions = [];
  if (messageIds.length) {
    const result = await supabase.from('message_reactions').select('id,message_id,user_id,emoji').in('message_id', messageIds);
    reactions = result.data || [];
  }
  const byId = new Map(currentMessages.map(m => [m.id, m]));
  const mediaUrls = new Map();
  for (const msg of currentMessages) {
    if (msg.media_path && !msg.deleted_at) {
      const bucket = msg.kind === 'sticker' ? 'stickers' : 'chat-media';
      let url = bucket === 'stickers' ? supabase.storage.from(bucket).getPublicUrl(msg.media_path).data.publicUrl : await getSignedMedia(msg.media_path, bucket);
      mediaUrls.set(msg.id, url);
    }
  }
  const reactionMap = new Map();
  reactions.forEach(r => { const list = reactionMap.get(r.message_id) || []; list.push(r); reactionMap.set(r.message_id, list); });
  node.innerHTML = `<div class="message-date-pill">Percakapan pribadi</div>` + currentMessages.map(msg => {
    const mine = msg.sender_id === me.id;
    if (msg.deleted_at) return `<article class="message-row ${mine?'mine':''}" data-message-id="${msg.id}"><div class="message-bubble"><span class="message-body"><i>Pesan ini dihapus</i></span></div></article>`;
    const reply = msg.reply_to ? byId.get(msg.reply_to) : null;
    const replyText = reply ? (reply.deleted_at ? 'Pesan dihapus' : (reply.body || reply.caption || (reply.kind === 'image' ? 'Foto' : reply.kind === 'audio' ? 'Voice note' : 'Lampiran'))) : '';
    const url = mediaUrls.get(msg.id);
    let mediaHtml = '';
    if (url && msg.kind === 'image') mediaHtml = `<img class="message-media" src="${escapeHtml(url)}" alt="Foto" loading="lazy">`;
    else if (url && msg.kind === 'video') mediaHtml = `<video class="message-media" controls playsinline preload="metadata" src="${escapeHtml(url)}"></video>`;
    else if (url && msg.kind === 'audio') mediaHtml = `<audio class="message-audio" controls preload="metadata" src="${escapeHtml(url)}"></audio>`;
    else if (url && msg.kind === 'sticker') mediaHtml = `<img class="message-sticker" src="${escapeHtml(url)}" alt="Stiker">`;
    else if (url && msg.kind === 'file') mediaHtml = `<a class="message-file-link" href="${escapeHtml(url)}" target="_blank" rel="noopener">📎 Buka lampiran</a>`;

    let body = '';
    if (msg.kind === 'text') {
      const statusPrefixMatch = msg.body.match(/^\[STATUS_REPLY:([^\]]+)\]\n([\s\S]*)$/);
      if (statusPrefixMatch) {
        body = `<div class="message-status-quote"><strong>◉ Balasan Status</strong><span>${escapeHtml(statusPrefixMatch[1])}</span></div><div class="message-body">${escapeHtml(statusPrefixMatch[2])}</div>`;
      } else {
        body = `<div class="message-body">${escapeHtml(msg.body)}</div>`;
      }
    }
    const caption = msg.caption ? `<div class="message-caption">${escapeHtml(msg.caption)}</div>` : '';
    const grouped = new Map();
    (reactionMap.get(msg.id) || []).forEach(r => { const item = grouped.get(r.emoji) || { count:0, mine:false }; item.count++; if (r.user_id === me.id) item.mine = true; grouped.set(r.emoji, item); });
    const reactionHtml = grouped.size ? `<div class="reaction-line">${[...grouped].map(([emoji, v]) => `<button class="reaction-chip" data-react-message="${msg.id}" data-react-emoji="${escapeHtml(emoji)}">${escapeHtml(emoji)} ${v.count}</button>`).join('')}</div>` : '';
    return `<article class="message-row ${mine?'mine':''}" data-message-id="${msg.id}" data-mine="${mine}"><div class="message-bubble">${reply ? `<div class="message-reply-ref"><strong>${reply.sender_id === me.id ? 'You' : escapeHtml(currentChat.display_name)}</strong><span>${escapeHtml(replyText.slice(0, 100))}</span></div>` : ''}${mediaHtml}${body}${caption}<div class="message-meta">${msg.edited_at ? '<span class="message-edited">diedit</span>' : ''}<span>${timeLabel(msg.created_at)}</span>${mine ? `<span>${msg.read_at ? '✓✓' : '✓'}</span>` : ''}</div></div>${reactionHtml}</article>`;
  }).join('');
  node.querySelectorAll('[data-react-message]').forEach(btn => btn.addEventListener('click', () => toggleReaction(btn.dataset.reactMessage, btn.dataset.reactEmoji)));
  if (scroll || (preservePosition && atBottom)) scrollMessagesToBottom(false);
}
function setReply(messageId) {
  const msg = currentMessages.find(m => m.id === messageId);
  if (!msg) return;
  replyTarget = msg;
  const text = msg.body || msg.caption || ({ image:'Foto', video:'Video', audio:'Voice note', file:'Lampiran', sticker:'Stiker' }[msg.kind] || 'Pesan');
  $('reply-text').textContent = text.slice(0, 120);
  $('reply-bar').classList.remove('hidden');
  $('message-input').focus();
}
async function sendMessage({ body = '', kind = 'text', caption = '', media_path = null, reply_to = null }) {
  if (!currentConversationId) throw new Error('Buka chat terlebih dahulu.');
  const row = { conversation_id:currentConversationId, sender_id:me.id, kind, body, caption, media_path, reply_to };
  const { error } = await supabase.from('messages').insert(row);
  if (error) throw error;
  await renderMessages(true);
  $('message-input').value = '';
  $('message-input').style.height = '40px';
  replyTarget = null; $('reply-bar').classList.add('hidden');
  renderChatList().catch(console.warn);
}
async function sendTypingSignal() {
  if (!typingChannel || !currentConversationId) return;
  const now = Date.now(); if (now - lastTypingAt < 1000) return; lastTypingAt = now;
  try { await typingChannel.send({ type:'broadcast', event:'typing', payload:{ user_id:me.id } }); } catch (e) { console.debug(e); }
}

async function uploadChatFile(file, forcedKind = null, caption = '') {
  if (!file) return;
  if (file.size > 50 * 1024 * 1024) throw new Error('Ukuran file maksimal 50 MB.');
  const detected = detectMediaKindAndMime(file);
  const kind = forcedKind || detected.kind;
  const safeName = (file.name || `media-${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  const path = `${currentConversationId}/${me.id}/${crypto.randomUUID()}-${safeName}`;
  const { error } = await supabase.storage.from('chat-media').upload(path, file, { contentType: detected.contentType, upsert: false });
  if (error) throw error;
  await sendMessage({ kind, caption, media_path: path, reply_to: replyTarget?.id || null });
}
function showMediaCaptionDialog(file) {
  const detected = detectMediaKindAndMime(file);
  if (!['image', 'video'].includes(detected.kind)) {
    return toast('Pilih file foto atau video.', 'error');
  }
  const previewUrl = URL.createObjectURL(file);
  const preview = detected.kind === 'image'
    ? `<img class="media-preview" src="${previewUrl}" alt="Preview">`
    : `<video class="media-preview" src="${previewUrl}" controls playsinline muted></video>`;
  openModal('Kirim media', `<div class="modal-form">${preview}<label>Caption<textarea id="media-caption" class="field-textarea" maxlength="1000" placeholder="Tambahkan caption..."></textarea></label><div class="modal-actions"><button class="btn secondary" data-close-modal>Batal</button><button id="send-media-confirm" class="btn primary">Kirim</button></div></div>`);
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
  let action = '';
  if (person.friend_state === 'none') action = `<button id="profile-add-friend" class="btn primary">＋ Tambah teman</button>`;
  if (person.friend_state === 'outgoing') action = '<button class="btn secondary" disabled>Permintaan terkirim</button>';
  if (person.friend_state === 'incoming') action = `<button id="profile-add-friend" class="btn primary">Add back</button>`;
  if (person.friend_state === 'friend') action = `<button id="profile-open-chat" class="btn primary">Chat</button><button id="profile-remove-friend" class="btn secondary">Hapus teman</button>`;
  const presence = person.friend_state === 'friend' ? (person.is_online ? '● Online' : lastSeenLabel(person.last_seen_at)) : 'Status aktivitas hanya terlihat oleh teman';
  openModal('Profil', `<div class="profile-modal">${avatarMarkup(person)}<h3>${escapeHtml(person.display_name)}</h3><p>@${escapeHtml(person.username)}</p><p>${escapeHtml(person.bio || 'Belum ada bio.')}</p><p>${escapeHtml(presence)}</p><div class="profile-actions">${action}</div></div>`);
  $('profile-add-friend')?.addEventListener('click', async () => { try { const { data, error } = await supabase.rpc('request_friend', { target_user: person.id }); if (error) throw error; toast(data === 'accepted' ? 'Sekarang kalian berteman!' : 'Permintaan teman terkirim.', 'success'); closeModal(); await refreshFriends(); await loadFriendRequests(); } catch (e) { toast(e.message, 'error'); } });
  $('profile-open-chat')?.addEventListener('click', () => { closeModal(); openChat(person.id); });
  $('profile-remove-friend')?.addEventListener('click', async () => { if (!confirm(`Hapus ${person.display_name} dari teman?`)) return; const { error } = await supabase.rpc('remove_friend', { other_user: person.id }); if (error) toast(error.message, 'error'); else { toast('Teman dihapus.'); closeModal(); await refreshFriends(); await renderChatList(); } });
}
async function showFriendRequests() {
  await loadFriendRequests();
  openModal('Permintaan teman', friendRequestRows.length ? friendRequestRows.map(r => `<div class="search-result">${avatarMarkup(r)}<div class="search-result-main"><strong>${escapeHtml(r.display_name)}</strong><small>@${escapeHtml(r.username)}</small></div><button class="btn primary small" data-accept-request="${r.id}">Terima</button></div>`).join('') : '<div class="empty-state"><div class="empty-icon">♡</div><strong>Belum ada permintaan</strong>Tidak ada permintaan teman baru.</div>');
  $('modal-card').querySelectorAll('[data-accept-request]').forEach(btn => btn.addEventListener('click', async () => { const { error } = await supabase.rpc('respond_friend_request', { request_id: btn.dataset.acceptRequest, accept_request: true }); if (error) toast(error.message, 'error'); else { toast('Permintaan diterima.', 'success'); await refreshFriends(); await loadFriendRequests(); await renderChatList(); showFriendRequests(); } }));
}

/* ============================================================================
   STATUS (SW) ALA WHATSAPP
   ============================================================================ */
async function refreshStoriesStrip() {
  const { data, error } = await supabase
    .from('status_updates')
    .select('id,user_id,kind,body,media_path,background,created_at,expires_at')
    .gt('expires_at', new Date().toISOString())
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
    if (userId === me.id) continue;
    const friend = friends.find(f => f.id === userId);
    if (friend) statusUsers.push({ ...friend, statuses: userStatuses, own: false });
  }
  const strip = $('stories-strip');
  strip.innerHTML = statusUsers.map((u, i) => `
    <button class="story-item ${u.own && !u.statuses.length ? 'story-own' : ''}" data-story-user="${u.id}" style="animation-delay:${i * 35}ms">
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
  const { data, error } = await supabase
    .from('status_updates')
    .select('id,user_id,kind,body,media_path,background,created_at,expires_at')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: true });
  if (error) { $('status-list').innerHTML = `<p class="modal-help">${escapeHtml(error.message)}</p>`; return; }

  const grouped = new Map();
  for (const status of (data || [])) {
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

  $('status-list').innerHTML = `<button class="status-card status-own-card" id="status-create-card"><span>＋</span><strong>Buat status</strong><small>Foto, video, atau teks</small></button>` + cards.join('');
  $('status-create-card').addEventListener('click', createStatus);
  $('status-list').querySelectorAll('[data-open-user-status]').forEach(btn => {
    btn.addEventListener('click', () => openUserStatuses(btn.dataset.openUserStatus));
  });
}

async function createStatus() {
  openModal('Buat status', `<div class="modal-form"><label>Isi teks / caption<textarea id="status-body" class="field-textarea" maxlength="1000" placeholder="Apa yang sedang terjadi?"></textarea></label><label>Foto atau video (opsional)<input id="status-file" class="field-input" type="file" accept="image/*,video/*,.mp4,.mov,.mkv,.webm,.3gp,.m4v"></label><label>Warna latar (untuk status teks)<select id="status-background" class="field-select"><option value="#6c42d9">Ungu</option><option value="#176c70">Teal</option><option value="#be5a77">Pink</option><option value="#24212b">Hitam</option></select></label><div class="modal-actions"><button class="btn secondary" data-close-modal>Batal</button><button id="status-publish" class="btn primary">Bagikan</button></div></div>`);
  $('status-publish').addEventListener('click', async e => {
    const btn = e.currentTarget; setBusy(btn, true, 'Mengunggah…');
    try {
      const file = $('status-file').files[0];
      const body = $('status-body').value.trim();
      if (!file && !body) throw new Error('Isi teks atau pilih foto/video.');
      let path = null;
      let kind = 'text';
      if (file) {
        if (file.size > 50 * 1024 * 1024) throw new Error('Ukuran video/foto maksimal 50 MB.');
        const detected = detectMediaKindAndMime(file);
        if (!['image', 'video'].includes(detected.kind)) {
          throw new Error('Pilih file foto atau video yang valid.');
        }
        kind = detected.kind;
        const safeName = (file.name || `status-${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
        path = `${me.id}/${crypto.randomUUID()}-${safeName}`;
        const { error } = await supabase.storage.from('status-media').upload(path, file, {
          contentType: detected.contentType,
          upsert: false
        });
        if (error) throw error;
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

async function openUserStatuses(userId) {
  const { data, error } = await supabase
    .from('status_updates')
    .select('*')
    .eq('user_id', userId)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: true });
  if (error || !data?.length) return toast(error?.message || 'Belum ada status.', 'error');
  const person = userId === me.id ? profile : friends.find(f => f.id === userId);
  if (!person) return;
  openWaStatusViewer(person, data, 0);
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
  try {
    await supabase.from('status_views').upsert(
      { status_id: status.id, viewer_id: me.id, viewed_at: new Date().toISOString() },
      { onConflict: 'status_id,viewer_id' }
    );
  } catch (e) { console.debug('Status view upsert:', e); }
}

async function fetchStatusViewers(statusId) {
  const rpcRes = await supabase.rpc('get_status_viewers', { target_status_id: statusId });
  if (!rpcRes.error && Array.isArray(rpcRes.data)) {
    return rpcRes.data;
  }
  const { data, error } = await supabase
    .from('status_views')
    .select('viewer_id, viewed_at')
    .eq('status_id', statusId)
    .order('viewed_at', { ascending: false });
  if (error || !data) return [];
  return data.map(row => {
    const f = friends.find(item => item.id === row.viewer_id) || { display_name: 'Teman', username: 'user', avatar_path: null };
    return {
      viewer_id: row.viewer_id,
      display_name: f.display_name,
      username: f.username,
      avatar_path: f.avatar_path,
      viewed_at: row.viewed_at
    };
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

  statusViewerState = {
    person,
    statuses,
    index: startIndex,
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
  await renderWaStatusSlide(startIndex);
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
    const targetStatus = statusViewerState.statuses[statusViewerState.index];
    const sendBtn = $('wa-status-reply-send');
    sendBtn.disabled = true;

    try {
      const statusSnippet = (targetStatus.body || (targetStatus.kind === 'video' ? '🎬 Video Status' : '📷 Foto Status')).slice(0, 70);
      const formattedBody = `[STATUS_REPLY:${statusSnippet}]\n${text}`;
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

async function loadCallHistory() {
  const { data, error } = await supabase.from('calls').select('id,caller_id,callee_id,kind,status,created_at,answered_at,ended_at').or(`caller_id.eq.${me.id},callee_id.eq.${me.id}`).order('created_at', { ascending:false }).limit(100);
  if (error) { $('call-history').innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`; return; }
  const rows = data || [];
  if (!rows.length) { $('call-history').innerHTML = '<div class="empty-state"><div class="empty-icon">↗</div><strong>Belum ada panggilan</strong>Riwayat voice call dan video call akan muncul di sini.</div>'; return; }
  $('call-history').innerHTML = rows.map((call, i) => {
    const otherId = call.caller_id === me.id ? call.callee_id : call.caller_id;
    const person = friends.find(f => f.id === otherId) || { display_name:'Teman', username:'user' };
    const missed = call.status === 'missed' || call.status === 'rejected';
    return `<div class="call-row" style="animation-delay:${i * 25}ms">${avatarMarkup(person)}<div class="call-row-main"><strong>${escapeHtml(person.display_name)}</strong><small>${call.kind === 'video' ? 'Video call' : 'Voice call'} · ${missed ? 'Tidak terjawab' : call.status === 'ended' ? 'Selesai' : call.status === 'ringing' ? 'Tidak dijawab' : 'Terhubung'} · ${dateTimeLabel(call.created_at)}</small></div><span class="call-row-kind">${call.kind === 'video' ? '▣' : '☎'}</span></div>`;
  }).join('');
}

async function loadStickers() {
  const { data: packs } = await supabase.from('sticker_packs').select('id,title,source,owner_id').order('created_at', { ascending:false });
  const { data: items } = await supabase.from('sticker_items').select('id,pack_id,owner_id,storage_path,emoji').order('created_at', { ascending:true });
  stickerItems = (items || []).map(item => ({ ...item, url: supabase.storage.from('stickers').getPublicUrl(item.storage_path).data.publicUrl, pack: (packs || []).find(p => p.id === item.pack_id) }));
}
function openStickerPicker() {
  const mine = stickerItems.filter(s => s.owner_id === me.id || s.pack?.owner_id === me.id);
  openModal('Stiker', `<div class="modal-form"><div class="sticker-grid">${mine.map(s => `<button class="sticker-choice" data-send-sticker="${s.id}"><img src="${escapeHtml(s.url)}" alt="Stiker">${escapeHtml(s.emoji)}</button>`).join('') || '<p class="modal-help">Belum ada stiker. Tambahkan dari foto atau impor paket Telegram.</p>'}</div><div class="settings-actions"><button id="make-sticker-button" class="btn secondary">Buat dari foto</button><button id="import-sticker-button" class="btn primary">Impor Telegram</button></div></div>`);
  $('modal-card').querySelectorAll('[data-send-sticker]').forEach(btn => btn.addEventListener('click', async () => { const item = stickerItems.find(s => s.id === btn.dataset.sendSticker); if (!item) return; try { await sendMessage({ kind:'sticker', media_path:item.storage_path, reply_to:replyTarget?.id || null }); closeModal(); } catch (e) { toast(e.message, 'error'); } }));
  $('make-sticker-button').addEventListener('click', makeSticker);
  $('import-sticker-button').addEventListener('click', importTelegramStickers);
}
function makeSticker() {
  openModal('Buat stiker dari foto', `<div class="modal-form"><label>Pilih foto<input id="sticker-photo" class="field-input" type="file" accept="image/png,image/jpeg,image/webp"></label><label>Emoji<input id="sticker-emoji" class="field-input" maxlength="8" value="🙂"></label><div class="modal-actions"><button class="btn secondary" data-close-modal>Batal</button><button id="save-sticker" class="btn primary">Simpan stiker</button></div></div>`);
  $('save-sticker').addEventListener('click', async e => { const btn = e.currentTarget; setBusy(btn, true, 'Menyimpan…'); try { const file = $('sticker-photo').files[0]; if (!file) throw new Error('Pilih foto dulu.'); if (file.size > 2 * 1024 * 1024) throw new Error('Foto stiker maksimal 2 MB.'); const packId = crypto.randomUUID(); const { data: pack, error: packError } = await supabase.from('sticker_packs').insert({ id: packId, owner_id: me.id, title: 'Stiker saya', source: 'custom' }).select().single(); if (packError) throw packError; const ext = file.type === 'image/png' ? 'png' : file.type === 'image/jpeg' ? 'jpg' : 'webp'; const path = `${me.id}/${pack.id}/${crypto.randomUUID()}.${ext}`; const { error: upErr } = await supabase.storage.from('stickers').upload(path, file, { contentType: file.type }); if (upErr) throw upErr; const { error } = await supabase.from('sticker_items').insert({ pack_id: pack.id, owner_id: me.id, storage_path: path, emoji: $('sticker-emoji').value || '🙂' }); if (error) throw error; await loadStickers(); toast('Stiker tersimpan.', 'success'); openStickerPicker(); } catch (err) { toast(err.message, 'error'); setBusy(btn, false); } });
}
async function importTelegramStickers() {
  openModal('Impor paket Telegram', `<div class="modal-form"><label>Link paket stiker<input id="telegram-pack-link" class="field-input" placeholder="https://t.me/addstickers/NamaPaket"></label><p class="modal-help">Paket stiker statis WebP/PNG didukung. Stiker animasi atau video belum didukung.</p><div class="modal-actions"><button class="btn secondary" data-close-modal>Batal</button><button id="telegram-import-submit" class="btn primary">Impor paket</button></div></div>`);
  $('telegram-import-submit').addEventListener('click', async e => { const btn = e.currentTarget; setBusy(btn, true, 'Mengimpor…'); try { const { data:{ session: current } } = await supabase.auth.getSession(); const response = await fetch('/api/import-telegram-stickers', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${current.access_token}` }, body:JSON.stringify({ name:$('telegram-pack-link').value.trim() }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Impor gagal'); await loadStickers(); toast(`${result.count} stiker berhasil diimpor.`, 'success'); closeModal(); } catch (err) { toast(err.message, 'error'); setBusy(btn, false); } });
}

function renderSettings() {
  if (!profile) return;
  const currentTheme = document.body.dataset.theme || 'liquid-glass';
  const dark = document.body.dataset.mode === 'dark';
  $('settings-content').innerHTML = `
    <section class="settings-card"><h3>Profil saya</h3><div class="profile-settings-head">${avatarMarkup(profile)}<div><strong>${escapeHtml(profile.display_name)}</strong><small>@${escapeHtml(profile.username)}</small></div></div><label class="modal-form">Nama tampilan<input id="setting-display-name" class="field-input" maxlength="48" value="${escapeHtml(profile.display_name)}"></label><label class="modal-form">Bio<textarea id="setting-bio" class="field-textarea" maxlength="160" placeholder="Tulis bio singkat...">${escapeHtml(profile.bio || '')}</textarea></label><label class="modal-form">Foto profil<input id="setting-avatar-file" class="field-input" type="file" accept="image/png,image/jpeg,image/webp,image/avif"></label><div class="settings-actions"><button id="save-profile" class="btn primary small">Simpan profil</button><button id="logout-button" class="btn secondary small">Keluar</button></div></section>
    <section class="settings-card"><h3>Tampilan</h3><div class="settings-row"><div><strong>Dark mode</strong><small>Ubah tampilan seluruh aplikasi.</small></div><input id="dark-mode-switch" class="switch" type="checkbox" ${dark ? 'checked' : ''}></div><h3 style="margin-top:16px">Pilih gaya UI</h3><div class="theme-grid">${THEMES.map(t => `<button class="theme-choice ${currentTheme === t[0] ? 'active' : ''}" data-theme-choice="${t[0]}"><strong>${t[1]}</strong><small>${t[2]}</small></button>`).join('')}</div></section>
    <section class="settings-card"><h3>Privasi</h3><div class="settings-row"><div><strong>Tampilkan status online</strong><small>Teman dapat melihat saat kamu aktif.</small></div><input id="privacy-online" class="switch" type="checkbox" ${profile.show_online ? 'checked' : ''}></div><div class="settings-row"><div><strong>Tampilkan terakhir dilihat</strong><small>Teman dapat melihat waktu terakhir aktif.</small></div><input id="privacy-lastseen" class="switch" type="checkbox" ${profile.show_last_seen ? 'checked' : ''}></div><div class="settings-row"><div><strong>Bagikan status ke teman</strong><small>Teman dapat melihat status 24 jam kamu.</small></div><input id="privacy-status" class="switch" type="checkbox" ${profile.show_status_to_friends ? 'checked' : ''}></div><button id="save-privacy" class="btn primary small">Simpan privasi</button></section>
    ${profile.is_owner ? `<section class="settings-card"><h3>Owner panel · Buat akun</h3><p class="modal-help">Hanya owner yang dapat membuat akun. Pendaftaran publik tidak disediakan.</p><label class="modal-form">Username<input id="new-account-username" class="field-input" maxlength="24" placeholder="username_baru"></label><label class="modal-form">Nama tampilan<input id="new-account-name" class="field-input" maxlength="48" placeholder="Nama pengguna"></label><label class="modal-form">Password<input id="new-account-password" class="field-input" type="password" minlength="10" placeholder="Minimal 10 karakter"></label><button id="create-account-button" class="btn primary small">＋ Buat akun</button></section>` : ''}
    <section class="settings-card"><h3>Stiker</h3><p class="modal-help">Buat stiker dari foto atau impor paket Telegram statis.</p><div class="settings-actions"><button id="settings-sticker-create" class="btn secondary small">Buat stiker</button><button id="settings-sticker-import" class="btn secondary small">Impor Telegram</button></div></section>
    <section class="settings-card"><h3>Tentang Putxz Private</h3><p class="modal-help">Versi 5.1 · Vercel + Supabase.</p></section>`;
  $('dark-mode-switch').addEventListener('change', e => { setTheme(document.body.dataset.theme, e.target.checked ? 'dark' : 'light'); renderSettings(); });
  $('settings-content').querySelectorAll('[data-theme-choice]').forEach(btn => btn.addEventListener('click', () => { setTheme(btn.dataset.themeChoice, document.body.dataset.mode); renderSettings(); toast(`Tema ${btn.dataset.themeChoice} diterapkan.`, 'success'); }));
  $('save-profile').addEventListener('click', saveProfile);
  $('save-privacy').addEventListener('click', savePrivacy);
  $('logout-button').addEventListener('click', logout);
  $('create-account-button')?.addEventListener('click', createAccount);
  $('settings-sticker-create').addEventListener('click', makeSticker);
  $('settings-sticker-import').addEventListener('click', importTelegramStickers);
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
async function savePrivacy() {
  const values = { show_online: $('privacy-online').checked, show_last_seen: $('privacy-lastseen').checked, show_status_to_friends: $('privacy-status').checked };
  const { error } = await supabase.from('profiles').update(values).eq('id', me.id);
  if (error) return toast(error.message, 'error');
  profile = { ...profile, ...values }; toast('Pengaturan privasi disimpan.', 'success'); await refreshFriends(); await renderChatList(); await refreshStoriesStrip();
}
async function createAccount(e) {
  const btn = e.currentTarget; setBusy(btn, true, 'Membuat akun…');
  try {
    const username = $('new-account-username').value.trim().toLowerCase(); const displayName = $('new-account-name').value.trim(); const password = $('new-account-password').value;
    const { data:{ session: current } } = await supabase.auth.getSession();
    const response = await fetch('/api/create-user', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${current.access_token}` }, body:JSON.stringify({ username, displayName, password }) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Gagal membuat akun.');
    $('new-account-username').value = ''; $('new-account-name').value = ''; $('new-account-password').value = ''; toast(`Akun @${result.user.username} berhasil dibuat.`, 'success');
  } catch (error) { toast(error.message, 'error'); } finally { setBusy(btn, false); }
}

async function toggleReaction(messageId, emoji) {
  const existing = currentMessages.length ? await supabase.from('message_reactions').select('id').eq('message_id', messageId).eq('user_id', me.id).eq('emoji', emoji).maybeSingle() : { data: null };
  if (existing.data?.id) { const { error } = await supabase.from('message_reactions').delete().eq('id', existing.data.id); if (error) toast(error.message, 'error'); }
  else { const { error } = await supabase.from('message_reactions').insert({ message_id: messageId, user_id: me.id, emoji }); if (error) toast(error.message, 'error'); }
  await renderMessages(false, true);
}
function messageActionMenu(messageId, x, y) {
  const msg = currentMessages.find(m => m.id === messageId); if (!msg) return;
  document.querySelector('.message-menu')?.remove();
  const menu = document.createElement('div'); menu.className = 'message-menu'; menu.style.left = `${Math.min(x, window.innerWidth - 205)}px`; menu.style.top = `${Math.min(y, window.innerHeight - 270)}px`;
  menu.innerHTML = `<div class="emoji-picker">${['❤️','😂','😮','😢','👍','🔥'].map(e => `<button data-menu-emoji="${e}">${e}</button>`).join('')}</div><button data-action="reply">↩ Balas</button>${msg.sender_id === me.id && !msg.deleted_at ? '<button data-action="edit">✎ Edit pesan</button><button data-action="delete">⌫ Hapus untuk semua</button>' : ''}`;
  document.body.appendChild(menu);
  menu.querySelectorAll('[data-menu-emoji]').forEach(btn => btn.addEventListener('click', async () => { await toggleReaction(msg.id, btn.dataset.menuEmoji); menu.remove(); }));
  menu.querySelector('[data-action="reply"]')?.addEventListener('click', () => { setReply(msg.id); menu.remove(); });
  menu.querySelector('[data-action="edit"]')?.addEventListener('click', () => { menu.remove(); editMessage(msg); });
  menu.querySelector('[data-action="delete"]')?.addEventListener('click', () => { menu.remove(); deleteMessage(msg); });
  setTimeout(() => document.addEventListener('pointerdown', function outside(e) { if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('pointerdown', outside); } }, { once: true }), 0);
}
function editMessage(msg) {
  if (msg.kind !== 'text') return toast('Untuk saat ini hanya pesan teks yang bisa diedit.');
  openModal('Edit pesan', `<div class="modal-form"><textarea id="edit-message-value" class="field-textarea" maxlength="4000">${escapeHtml(msg.body)}</textarea><div class="modal-actions"><button class="btn secondary" data-close-modal>Batal</button><button id="save-edit-message" class="btn primary">Simpan</button></div></div>`);
  $('save-edit-message').addEventListener('click', async () => { const body = $('edit-message-value').value.trim(); if (!body) return toast('Pesan tidak boleh kosong.', 'error'); const { error } = await supabase.from('messages').update({ body, edited_at: new Date().toISOString() }).eq('id', msg.id).eq('sender_id', me.id); if (error) toast(error.message, 'error'); else { closeModal(); toast('Pesan diedit.'); await renderMessages(false, true); } });
}
async function deleteMessage(msg) {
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
  list.addEventListener('touchstart', e => { const row = e.target.closest('.message-row'); if (!row) return; const touch = e.touches[0]; holdTimer = setTimeout(() => messageActionMenu(row.dataset.messageId, touch.clientX, touch.clientY), 520); }, { passive: true });
  ['touchend','touchmove','touchcancel'].forEach(evt => list.addEventListener(evt, () => clearTimeout(holdTimer), { passive: true }));
}

/* ============================================================================
   CALL & VIDEO CALL
   ============================================================================ */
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
  const audioTrack = activeCall.localStream?.getAudioTracks()[0];
  const videoTrack = activeCall.localStream?.getVideoTracks()[0];
  const muted = !audioTrack || !audioTrack.enabled;
  const camOn = Boolean(videoTrack && videoTrack.enabled && activeCall.cameraEnabled);

  $('mute-call').classList.toggle('active', muted);
  $('camera-call').classList.toggle('active', !camOn);
  $('flip-camera').disabled = !camOn;
  $('flip-camera').style.opacity = camOn ? '1' : '0.45';

  $('local-video').classList.toggle('hidden', !camOn);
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
  } else if (localVidTracks.length && activeCall.cameraEnabled) {
    floatingVideo.srcObject = activeCall.localStream;
    floatingVideo.classList.remove('hidden');
    floatingFallback.classList.add('hidden');
  } else {
    floatingVideo.srcObject = null;
    floatingVideo.classList.add('hidden');
    floatingFallback.classList.remove('hidden');
  }
}

async function startCall(friend, kind) {
  if (!friend) return;
  let acquiredStream = null;
  try {
    secureMediaCheck();
    const localStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: kind === 'video' ? { facingMode: 'user' } : false
    });
    acquiredStream = localStream;
    const { data: call, error } = await supabase.from('calls').insert({ caller_id: me.id, callee_id: friend.id, kind, status: 'ringing' }).select().single();
    if (error) throw error;
    activeCall = {
      id: call.id,
      peer: friend,
      kind,
      role: 'caller',
      localStream,
      remoteStream: null,
      pc: null,
      channel: null,
      remoteCandidates: [],
      startedAt: null,
      facingMode: 'user',
      cameraEnabled: kind === 'video'
    };
    await prepareCallUi(friend, kind, 'Memanggil…');
    await setupPeerConnection();
    await subscribeCallSignals();
    const offer = await activeCall.pc.createOffer();
    await activeCall.pc.setLocalDescription(offer);
    await sendCallSignal('offer', offer);
    toast('Memanggil teman…');
  } catch (error) {
    acquiredStream?.getTracks().forEach(t => t.stop());
    toast(error.message || 'Panggilan gagal dimulai.', 'error');
    await closeActiveCall(true);
  }
}

async function showIncomingCall(call) {
  const friend = friends.find(f => f.id === call.caller_id); if (!friend) return;
  incomingCall = { call, friend };
  $('incoming-name').textContent = friend.display_name;
  $('incoming-kind').textContent = call.kind === 'video' ? 'Video call' : 'Voice call';
  $('incoming-call').classList.remove('hidden');
  $('accept-call').onclick = () => acceptIncomingCall();
  $('decline-call').onclick = async () => {
    await supabase.from('calls').update({ status: 'rejected', ended_at: new Date().toISOString() }).eq('id', call.id);
    $('incoming-call').classList.add('hidden');
    incomingCall = null;
  };
}

async function acceptIncomingCall() {
  if (!incomingCall) return;
  const { call, friend } = incomingCall;
  try {
    secureMediaCheck();
    const localStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: call.kind === 'video' ? { facingMode: 'user' } : false
    });
    activeCall = {
      id: call.id,
      peer: friend,
      kind: call.kind,
      role: 'callee',
      localStream,
      remoteStream: null,
      pc: null,
      channel: null,
      remoteCandidates: [],
      startedAt: null,
      facingMode: 'user',
      cameraEnabled: call.kind === 'video'
    };
    $('incoming-call').classList.add('hidden'); incomingCall = null;
    await prepareCallUi(friend, call.kind, 'Menghubungkan…');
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
      try { await activeCall.pc.addIceCandidate(new RTCIceCandidate(item.payload)); } catch (e) { console.warn(e); }
    }
    await flushRemoteCandidates();
    const answer = await activeCall.pc.createAnswer();
    await activeCall.pc.setLocalDescription(answer);
    await sendCallSignal('answer', answer);
    await supabase.from('calls').update({ status: 'accepted', answered_at: new Date().toISOString() }).eq('id', call.id);
  } catch (error) {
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
    $('remote-audio').srcObject = stream;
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
    try { await activeCall.pc.addIceCandidate(candidate); } catch (e) { console.warn(e); }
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
  if (!activeCall) return;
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
  } catch (e) {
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
  if (callDurationTimer) clearInterval(callDurationTimer); callDurationTimer = null;
  if (activeCall) {
    const call = activeCall;
    if (!remote) {
      try { await supabase.from('call_signals').insert({ call_id: call.id, from_user: me.id, signal_type: 'bye', payload: {} }); } catch {}
      try { await supabase.from('calls').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', call.id); } catch {}
    }
    activeCall = null;
    try { call.pc?.close(); } catch {}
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

/* ============================================================================
   VOICE NOTE (VN) RECORDING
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
  $('record-button').textContent = '♫';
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
    recordingStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordingChunks = [];
    recordingCanceled = false;

    const preferredMime = pickSupportedAudioMime();
    recorder = preferredMime ? new MediaRecorder(recordingStream, { mimeType: preferredMime }) : new MediaRecorder(recordingStream);

    recorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) recordingChunks.push(e.data);
    };

    recorder.onstop = async () => {
      recordingStream?.getTracks().forEach(t => t.stop());
      recordingStream = null;
      const wasCanceled = recordingCanceled;
      const rawMime = recorder?.mimeType || preferredMime || 'audio/webm';
      const cleanMime = rawMime.split(';')[0].trim() || 'audio/webm';
      const ext = cleanMime.includes('mp4') ? 'm4a' : cleanMime.includes('ogg') ? 'ogg' : 'webm';
      stopRecordingUi();

      if (wasCanceled) {
        toast('Voice note dibatalkan.');
        return;
      }
      const blob = new Blob(recordingChunks, { type: cleanMime });
      if (blob.size > 0) {
        const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: cleanMime });
        try {
          await uploadChatFile(file, 'audio');
          toast('Voice note terkirim.', 'success');
        } catch (e) {
          toast(e.message || 'Gagal mengirim voice note.', 'error');
        }
      } else {
        toast('Rekaman terlalu singkat.', 'error');
      }
    };

    recorder.start(250);
    recordingStartedAt = Date.now();
    $('recording-timer').textContent = 'Merekam VN 00:00';
    $('recording-bar').classList.remove('hidden');
    $('record-button').textContent = '↑';
    $('record-button').classList.add('recording');

    recordingTimer = setInterval(() => {
      const s = Math.floor((Date.now() - recordingStartedAt) / 1000);
      $('recording-timer').textContent = `Merekam VN ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }, 500);
  } catch (error) {
    stopRecordingUi();
    toast(error.message || 'Tidak bisa mengakses mikrofon.', 'error');
  }
}

function bindEvents() {
  $('login-form').addEventListener('submit', async e => { e.preventDefault(); const button = $('login-submit'); setBusy(button, true, 'Masuk…'); try { await login($('login-username').value, $('login-password').value); toast('Berhasil masuk.', 'success'); } catch (error) { toast(error.message, 'error'); } finally { setBusy(button, false); } });
  document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.view)));
  $('new-friend-button').addEventListener('click', openFindFriends);
  $('requests-button').addEventListener('click', showFriendRequests);
  $('my-avatar-button').addEventListener('click', () => setView('settings'));
  $('add-status-button').addEventListener('click', createStatus);
  $('add-status-button-2').addEventListener('click', createStatus);

  $('global-search').addEventListener('input', e => {
    clearTimeout(searchTimer);
    $('clear-search').classList.toggle('hidden', !e.target.value);
    searchTimer = setTimeout(() => searchUsers(e.target.value, $('search-results')), 250);
    if (!e.target.value) { $('search-results').classList.add('hidden'); renderChatList(); }
    else $('search-results').classList.remove('hidden');
  });
  $('clear-search').addEventListener('click', () => { $('global-search').value = ''; $('clear-search').classList.add('hidden'); $('search-results').classList.add('hidden'); renderChatList(); });

  $('chat-back').addEventListener('click', async () => {
    if (recorder && recorder.state === 'recording') { recordingCanceled = true; recorder.stop(); }
    if (messageChannel) await supabase.removeChannel(messageChannel); messageChannel = null;
    if (typingChannel) await supabase.removeChannel(typingChannel); typingChannel = null;
    currentChat = null; currentConversationId = null;
    await refreshFriends(); await renderChatList(); showScreen('app'); setView('chats');
  });
  $('chat-profile-button').addEventListener('click', async () => { const { data } = await supabase.rpc('search_users', { search_text: currentChat.username }); const person = (data || []).find(p => p.id === currentChat.id); if (person) showPublicProfile(person); });
  $('chat-menu-button').addEventListener('click', () => openModal('Percakapan', `<div class="modal-form"><button id="chat-remove-friend" class="btn danger">Hapus teman</button><p class="modal-help">Setelah dihapus, kalian tidak bisa mengirim pesan, melihat status, atau menelepon satu sama lain.</p></div>`));
  $('modal-card').addEventListener('click', async e => { if (e.target.id === 'chat-remove-friend') { if (confirm(`Hapus ${currentChat.display_name} dari teman?`)) { const { error } = await supabase.rpc('remove_friend', { other_user: currentChat.id }); if (error) toast(error.message, 'error'); else { $('chat-back').click(); closeModal(); toast('Teman dihapus.'); } } } });

  $('cancel-reply').addEventListener('click', () => { replyTarget = null; $('reply-bar').classList.add('hidden'); });
  $('composer').addEventListener('submit', async e => {
    e.preventDefault();
    const body = $('message-input').value.trim();
    if (!body) return;
    const send = $('send-button'); send.disabled = true;
    try { await sendMessage({ body, kind: 'text', reply_to: replyTarget?.id || null }); }
    catch (error) { toast(error.message, 'error'); }
    finally { send.disabled = false; $('message-input').focus({ preventScroll: true }); }
  });
  $('message-input').addEventListener('input', () => {
    const input = $('message-input');
    input.style.height = '40px';
    input.style.height = Math.min(input.scrollHeight, 110) + 'px';
    sendTypingSignal();
  });
  $('message-input').addEventListener('focus', () => {
    setTimeout(() => scrollMessagesToBottom(false), 180);
  });

  $('attach-button').addEventListener('click', () => openModal('Kirim lampiran', `<div class="modal-form"><button id="choose-photo-video" class="btn secondary">▧ Foto atau video</button><button id="choose-document" class="btn secondary">📎 Dokumen atau audio</button></div>`));
  $('modal-card').addEventListener('click', e => {
    if (e.target.id === 'choose-photo-video') { closeModal(); $('media-input').click(); }
    if (e.target.id === 'choose-document') { closeModal(); $('file-input').click(); }
  });
  $('media-input').addEventListener('change', e => { const file = e.target.files[0]; if (file) showMediaCaptionDialog(file); e.target.value = ''; });
  $('file-input').addEventListener('change', async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return; try { await uploadChatFile(file); toast('File terkirim.', 'success'); } catch (error) { toast(error.message, 'error'); } });

  $('sticker-button').addEventListener('click', openStickerPicker);
  $('record-button').addEventListener('click', toggleRecording);
  $('cancel-recording').addEventListener('click', () => {
    if (recorder && recorder.state === 'recording') { recordingCanceled = true; recorder.stop(); }
  });

  $('voice-call-button').addEventListener('click', () => startCall(currentChat, 'voice'));
  $('video-call-button').addEventListener('click', () => startCall(currentChat, 'video'));
  $('end-call').addEventListener('click', () => closeActiveCall(false));
  $('floating-end-call').addEventListener('click', () => closeActiveCall(false));
  $('minimize-call').addEventListener('click', () => {
    $('call-overlay').classList.add('hidden');
    $('floating-call').classList.remove('hidden');
    syncFloatingCallView();
  });
  $('restore-call').addEventListener('click', () => {
    $('call-overlay').classList.remove('hidden');
    $('floating-call').classList.add('hidden');
  });
  $('mute-call').addEventListener('click', () => {
    const track = activeCall?.localStream?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      updateCallControlStates();
    }
  });
  $('camera-call').addEventListener('click', toggleCallCamera);
  $('flip-camera').addEventListener('click', flipCallCamera);

  $('modal-root').addEventListener('click', e => { if (e.target.dataset.closeModal !== undefined || e.target.classList.contains('modal-backdrop')) closeModal(); });
  bindReplySwipe();
  bindWaStatusEvents();
  setupFloatingCallDrag();
}

async function initialize() {
  setupViewportSync();
  setTheme(localStorage.getItem('putxz-theme') || 'liquid-glass', localStorage.getItem('putxz-mode') || 'light');
  bindEvents();
  try {
    await loadConfig();
    const { data: { session: existing } } = await supabase.auth.getSession();
    if (existing) { session = existing; me = existing.user; await loadMyProfile(); await startApplication(); }
    else showScreen('login');
    supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (event === 'SIGNED_OUT') { showScreen('login'); }
      if (event === 'TOKEN_REFRESHED') session = newSession;
    });
  } catch (error) {
    showScreen('login');
    toast(error.message || 'Aplikasi belum dikonfigurasi.', 'error');
    const note = document.querySelector('.login-note');
    if (note) note.innerHTML = '<i></i> Setup Supabase dan Vercel belum selesai. Lihat README.md.';
  }
}

initialize();
