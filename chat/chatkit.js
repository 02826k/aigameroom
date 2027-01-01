/* =====================================================================
 *  AI게임장 친구 (공용, 친구 목록·1:1 대화)  —  aigameroom/chat/chatkit.js
 *  친구 목록 · 친구 관리(추가·삭제·차단·차단 해제) · 1:1 대화를 한 파일로.
 *  게임장(index.html)에서는 채팅 탭 안에, 다른 게임에서는 화면 구석 작은 버튼으로 붙여요.
 *
 *  다른 게임에 붙이기 (한 줄):
 *    <script src="https://02826k.github.io/aigameroom/chat/chatkit.js" data-game="저격수"></script>
 *  → AI게임장에 로그인한 사람에게만 왼쪽 아래 👥 친구 버튼이 생겨요. (three.js·avatar.js 는 없으면 알아서 불러와요)
 *  직접 다루기: AIGChat.init({ game:'저격수', float:true, corner:'left' })  ·  AIGChat.open(pid)  ·  AIGChat.where('저격수')
 * ===================================================================== */
(function (root) {
'use strict';
if (root.AIGChat) return;
const API = 'https://02826k.duckdns.org';
const SELF = document.currentScript;
const BASE = (SELF && SELF.src) ? SELF.src.replace(/[^/]*(\?.*)?$/, '') : 'https://02826k.github.io/aigameroom/chat/';
const LOBBY = 'https://02826k.github.io/aigameroom/';
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------- 스크립트 불러오기 ----------------
function loadScript(src) { return new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s); }); }
let libP = null;
function needLibs() {
  if (!libP) libP = (async () => {
    if (!root.THREE) { await loadScript(BASE + 'three.min.js'); if (!root.THREE) await loadScript('https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'); }
    if (!root.AIGAvatar) await loadScript(BASE + 'avatar.js');
    return !!(root.THREE && root.AIGAvatar);
  })();
  return libP;
}
let ioP = null;
function needIo() { if (!ioP) ioP = (async () => { if (root.io) return true; await loadScript(API + '/socket.io/socket.io.js'); if (!root.io) await loadScript('https://cdn.socket.io/4.7.5/socket.io.min.js'); return !!root.io; })(); return ioP; }

// ---------------- 얼굴 그림 ----------------
const faceCache = new Map(); let fR = null, fS = null, fC = null, fFail = false;
function faceUrl(avatar) {
  if (!avatar || fFail || !root.THREE || !root.AIGAvatar) return '';
  const key = JSON.stringify(avatar); if (faceCache.has(key)) return faceCache.get(key);
  try {
    const T = root.THREE, A = root.AIGAvatar;
    if (!fR) {
      fR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); fR.setSize(96, 96); fR.setPixelRatio(1); fR.setClearColor(0, 0);
      fS = new T.Scene(); fS.add(new T.HemisphereLight(0xffffff, 0x9a9aaa, 1)); const l = new T.DirectionalLight(0xffffff, .5); l.position.set(3, 5, 6); fS.add(l);
      fC = new T.PerspectiveCamera(30, 1, .1, 30);
    }
    const P = A.build(avatar, { shadow: false }); if (P.pet) P.pet.visible = false; P.g.rotation.y = .3; A.animate(P, 0, 'idle'); fS.add(P.g);
    fC.position.set(0, 2.5, 2.45); fC.lookAt(0, 2.28, 0); fR.render(fS, fC);
    const url = fR.domElement.toDataURL('image/png'); fS.remove(P.g); A.dispose(P); faceCache.set(key, url); return url;
  } catch (e) { fFail = true; return ''; }
}
const COLORS = ['#2a5ad0', '#e0407a', '#2a9a5a', '#d08a1a', '#7a3aff', '#1aa0c0'];
function faceHTML(p, size) {
  const u = faceUrl(p && p.avatar);
  if (u) return `<img src="${u}" alt="" style="width:${size}px;height:${size}px">`;
  const n = (p && p.name) || '?'; let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `<span class="aigc-ini" style="width:${size}px;height:${size}px;background:${COLORS[h % COLORS.length]};font-size:${Math.round(size * .42)}px">${esc(n.slice(0, 1))}</span>`;
}

// ---------------- 시간 ----------------
function ago(t) {
  if (!t) return ''; const s = (Date.now() - t) / 1000;
  if (s < 60) return '방금'; if (s < 3600) return Math.floor(s / 60) + '분 전'; if (s < 86400) return Math.floor(s / 3600) + '시간 전';
  if (s < 86400 * 7) return Math.floor(s / 86400) + '일 전'; const d = new Date(t); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
}
function hm(t) { const d = new Date(t); let h = d.getHours(); const ap = h < 12 ? '오전' : '오후'; h = h % 12 || 12; return ap + ' ' + h + ':' + String(d.getMinutes()).padStart(2, '0'); }
function dayLabel(t) { const d = new Date(t); return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
function statusText(f) { if (f.online) return f.game ? (f.game === 'AI게임장' ? 'AI게임장 둘러보는 중' : f.game + ' 하는 중') : '접속 중'; return f.seen ? ago(f.seen) + ' 접속' : '오프라인'; }

// ---------------- CSS ----------------
const CSS = `
.aigc{--b:#2a5ad0;font-family:'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif;color:#1b1d24;box-sizing:border-box;display:flex;background:#fff;overflow:hidden;position:relative;text-align:left;line-height:1.35}
.aigc *{box-sizing:border-box;margin:0;padding:0;font-family:inherit}
.aigc button{cursor:pointer;border:0;background:none;color:inherit;font:inherit}
.aigc-list{flex:1;min-width:0;display:flex;flex-direction:column;border-right:1px solid #eceef3}
.aigc-conv{flex:1.5;min-width:0;display:none;flex-direction:column;background:#fafbfc}
.aigc.wide .aigc-list{flex:0 0 330px}.aigc.wide .aigc-conv{display:flex}
.aigc:not(.wide).conv .aigc-list{display:none}.aigc:not(.wide).conv .aigc-conv{display:flex}
.aigc.wide [data-a=back]{display:none}
.aigc-hd{display:flex;align-items:center;gap:8px;padding:12px 14px 8px}
.aigc-hd h3{font-size:19px;font-weight:900;flex:1}
.aigc-ib{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#3a3d48;position:relative}
.aigc-ib:hover{background:#f0f1f5}.aigc-ib svg{width:21px;height:21px}
.aigc-ib .aigc-dot{position:absolute;top:3px;right:3px}
.aigc-seg{display:flex;gap:4px;padding:0 14px 8px}
.aigc-seg button{flex:1;padding:7px 0;border-radius:10px;background:#f1f2f6;font-size:13px;font-weight:800;color:#5a5f6e;position:relative}
.aigc-seg button.on{background:#1b1d24;color:#fff}
.aigc-srch{margin:0 14px 8px;display:flex;align-items:center;gap:6px;background:#f1f2f6;border-radius:12px;padding:0 10px}
.aigc-srch input{flex:1;border:0;background:none;padding:9px 0;font-size:14px;outline:none;min-width:0}
.aigc-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:12px}
.aigc-row{display:flex;align-items:center;gap:10px;padding:8px 14px;cursor:pointer}
.aigc-row:hover{background:#f5f6f9}.aigc-row.on{background:#eef2ff}
.aigc-av{position:relative;flex:none;border-radius:50%;background:#e4e7ee;overflow:hidden;display:flex}
.aigc-avw{position:relative;flex:none}
.aigc-av img{display:block;object-fit:cover}
.aigc-ini{display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;border-radius:50%}
.aigc-on{position:absolute;right:0;bottom:0;width:13px;height:13px;border-radius:50%;background:#2ac05a;border:2px solid #fff}
.aigc-mid{flex:1;min-width:0}
.aigc-nm{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aigc-sub{font-size:12px;color:#7a7f8e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.aigc-sub.g{color:#1a9a4a;font-weight:700}
.aigc-rt{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none}
.aigc-tm{font-size:11px;color:#9aa0ae}
.aigc-badge{min-width:20px;height:20px;border-radius:10px;background:#e0342a;color:#fff;font-size:11px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;padding:0 6px}
.aigc-dot{width:9px;height:9px;border-radius:50%;background:#e0342a;display:inline-block}
.aigc-sec{font-size:13px;font-weight:900;color:#5a5f6e;padding:12px 14px 4px;display:flex;align-items:center;gap:6px}
.aigc-btn{padding:6px 11px;border-radius:9px;background:#eef0f4;font-size:12px;font-weight:800;color:#3a3d48;white-space:nowrap}
.aigc-btn.p{background:var(--b);color:#fff}.aigc-btn.r{color:#d0342a}.aigc-btn:disabled{opacity:.5;cursor:default}
.aigc-acts{display:flex;gap:5px;flex:none;flex-wrap:wrap;justify-content:flex-end}
.aigc-empty{text-align:center;color:#7a7f8e;font-size:14px;padding:30px 20px;line-height:1.6}
.aigc-empty b{display:block;font-size:16px;color:#1b1d24;margin-bottom:4px}
.aigc-banner{margin:4px 14px 6px;padding:10px 12px;border-radius:12px;background:#fff4e0;color:#8a5200;font-size:13px;font-weight:800;display:flex;align-items:center;gap:8px;cursor:pointer}
.aigc-chd{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#fff;border-bottom:1px solid #eceef3}
.aigc-msgs{flex:1;overflow-y:auto;padding:12px 12px 6px;-webkit-overflow-scrolling:touch}
.aigc-day{text-align:center;font-size:11px;color:#9aa0ae;margin:12px 0 8px}
.aigc-m{display:flex;align-items:flex-end;gap:6px;margin:3px 0}
.aigc-m.me{justify-content:flex-end}
.aigc-bb{max-width:74%;padding:8px 12px;border-radius:16px;font-size:14px;white-space:pre-wrap;word-break:break-word;background:#fff;border:1px solid #e6e8ee}
.aigc-m.me .aigc-bb{background:var(--b);color:#fff;border-color:var(--b)}
.aigc-m.pend .aigc-bb{opacity:.6}.aigc-m.fail .aigc-bb{background:#fde8e6;color:#a0241a;border-color:#f4b8b0}
.aigc-mt{font-size:10px;color:#9aa0ae;white-space:nowrap;padding-bottom:2px}
.aigc-more{display:block;margin:4px auto 8px;font-size:12px;color:#5a5f6e;background:#eef0f4;border-radius:12px;padding:5px 12px}
.aigc-typing{font-size:12px;color:#7a7f8e;padding:0 14px 4px;height:18px}
.aigc-cmp{display:flex;align-items:flex-end;gap:8px;padding:8px 10px 10px;background:#fff;border-top:1px solid #eceef3}
.aigc-cmp textarea{flex:1;resize:none;border:1px solid #d4d7df;border-radius:18px;padding:9px 14px;font-size:14px;max-height:110px;outline:none;min-height:40px;line-height:1.35}
.aigc-cmp textarea:focus{border-color:var(--b)}
.aigc-send{width:40px;height:40px;border-radius:50%;background:var(--b)!important;color:#fff!important;display:flex;align-items:center;justify-content:center;flex:none}
.aigc-send svg{width:19px;height:19px}
.aigc-ph{flex:1;display:flex;align-items:center;justify-content:center;color:#9aa0ae;font-size:14px;font-weight:700;text-align:center;padding:20px}
.aigc-menu{position:absolute;right:10px;top:54px;background:#fff;border-radius:12px;box-shadow:0 8px 24px #0003;padding:6px;z-index:5;min-width:150px}
.aigc-menu button{display:block;width:100%;text-align:left;padding:9px 12px;border-radius:8px;font-size:14px;font-weight:700}
.aigc-menu button:hover{background:#f3f4f7}.aigc-menu .r{color:#d0342a}
.aigc-toast{position:absolute;left:50%;bottom:74px;transform:translateX(-50%);background:#1b1d24ee;color:#fff;padding:8px 14px;border-radius:18px;font-size:13px;font-weight:700;z-index:9;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.aigc-login{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:30px;text-align:center;color:#5a5f6e;font-size:14px;font-weight:700}
.aigc-fab{position:fixed;bottom:16px;z-index:99998;width:52px;height:52px;border-radius:50%;background:#2a5ad0;color:#fff;border:3px solid #fff;box-shadow:0 4px 14px #0005;display:flex;align-items:center;justify-content:center;cursor:pointer}
.aigc-fab svg{width:26px;height:26px}
.aigc-fab .aigc-badge{position:absolute;top:-6px;right:-6px}
.aigc-float{position:fixed;bottom:78px;z-index:99999;width:min(360px,94vw);height:min(540px,72vh);border-radius:18px;box-shadow:0 14px 40px #0006}
.aigc-x{position:absolute;right:8px;top:8px;z-index:6}
.aigc-strip{display:flex;gap:10px;overflow-x:auto;padding:4px 2px 8px;scrollbar-width:none;font-family:'Noto Sans KR','Malgun Gothic',sans-serif}
.aigc-strip::-webkit-scrollbar{display:none}
.aigc-st{flex:none;width:70px;text-align:center;cursor:pointer;background:none;border:0;padding:0;color:#1e1b18}
.aigc-st .aigc-avw{margin:0 auto}
.aigc-st .aigc-av{width:62px;height:62px;border:2px solid #fff;box-shadow:0 2px 6px #0002;background:#ece6e1}
.aigc-st .aigc-on{width:15px;height:15px;right:1px;bottom:1px}
.aigc-st .n{font-size:11px;font-weight:800;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aigc-st .s{font-size:10px;color:#1a9a4a;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aigc-st .plus{width:62px;height:62px;border-radius:50%;background:#e8e1dc;display:flex;align-items:center;justify-content:center;color:#6a5f58;margin:0 auto}
.aigc-st .plus svg{width:28px;height:28px}
`;
const ICON = {
  add: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="8" r="4"/><path d="M2.5 21c.8-4.2 3.8-6.5 7.5-6.5 1.7 0 3.2.4 4.5 1.3"/><path d="M19 14v7M15.5 17.5h7"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  friends: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3.4-6 6.5-6s5.7 2 6.5 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14c3 0 5 2 5.5 5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  srch: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#8a8f9e" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/></svg>'
};

// ---------------- 상태 ----------------
const S = {
  opts: { game: '' }, lobbyTok: null, tok: '', me: null, state: 'off', // off | loading | on | need | error
  friends: [], incoming: [], outgoing: [], blocked: [], byPid: new Map(),
  msgs: new Map(), more: new Map(), peerRead: new Map(), active: null, view: 'chats', q: '', results: null,
  sock: null, typing: new Map(), roots: [], strips: [], listeners: [], open: false
};
const unreadTotal = () => S.friends.reduce((a, f) => a + (f.unread || 0), 0);
function emit() { const n = unreadTotal(), r = S.incoming.length; for (const fn of S.listeners) try { fn({ unread: n, requests: r, state: S.state }); } catch (e) {} renderFab(); }
function req(path, body, method) {
  return new Promise(res => {
    const ctl = root.AbortController ? new AbortController() : null; const tm = setTimeout(() => { if (ctl) ctl.abort(); res({ ok: false, error: '서버가 답하지 않아요.' }); }, 9000);
    fetch(API + '/api/chat' + path, { method: method || (body ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.tok }, body: body ? JSON.stringify(body) : undefined, signal: ctl ? ctl.signal : undefined })
      .then(r => r.json().catch(() => ({})).then(j => { clearTimeout(tm); j.status = r.status; if (j.ok == null) j.ok = r.ok; if (r.status === 401 && path !== '/login') { S.state = 'need'; renderAll(); } res(j); }))
      .catch(() => { clearTimeout(tm); res({ ok: false, error: '서버에 연결하지 못했어요.' }); });
  });
}
function lobbyToken() {
  for (const k of ['aigameroom_jwt_token', 'hero_clicker_jwt_token', 'abuse_jwt_token', 'sky2026_jwt_token']) { try { const v = localStorage.getItem(k); if (v) return v; } catch (e) {} }
  return null;
}
async function start() {
  const tok = S.lobbyTok;
  if (!tok) { stop(); S.state = 'need'; renderAll(); return; }
  S.state = 'loading'; renderAll();
  await needLibs();
  const r = await root.AIGAvatar.login(tok);
  if (tok !== S.lobbyTok) return;
  if (!r.ok) { S.state = (r.code === 'NEED_LOGIN' || r.code === 'DUPLICATE_LOGIN' || r.code === 'NEED_NICK') ? 'need' : 'error'; S.err = r.error || ''; renderAll(); if (S.state === 'error') setTimeout(() => { if (S.state === 'error' && S.lobbyTok === tok) start(); }, 15000); return; }
  S.tok = r.token; S.me = { pid: r.pid, name: r.name, avatar: r.avatar ? root.AIGAvatar.normalize(r.avatar) : root.AIGAvatar.normalize(root.AIGAvatar.DEFAULTS.m) };
  S.state = 'on'; await loadFriends(); connect();
}
function stop() {
  if (S.sock) { try { S.sock.close(); } catch (e) {} S.sock = null; }
  S.tok = ''; S.me = null; S.friends = []; S.incoming = []; S.outgoing = []; S.blocked = []; S.byPid.clear(); S.msgs.clear(); S.active = null; S.results = null;
}
let fTimer = 0;
async function loadFriends() {
  const r = await req('/friends'); if (!r.ok) return;
  S.friends = r.friends || []; S.incoming = r.incoming || []; S.outgoing = r.outgoing || []; S.blocked = r.blocked || [];
  S.byPid = new Map(S.friends.map(f => [f.pid, f]));
  if (S.active && !S.byPid.has(S.active)) { S.active = null; }
  renderAll(); emit();
}
function friendsSoon() { clearTimeout(fTimer); fTimer = setTimeout(loadFriends, 250); }
async function connect() {
  if (!(await needIo()) || !S.tok) return;
  if (S.sock) try { S.sock.close(); } catch (e) {}
  const sock = root.io(API + '/chat', { auth: { token: S.tok, game: S.opts.game || '' }, transports: ['websocket', 'polling'], reconnectionDelayMax: 10000 });
  S.sock = sock;
  sock.on('connect', () => { loadFriends(); if (S.active) openConv(S.active, true); });
  sock.on('msg', m => onMsg(m));
  sock.on('read', r => { S.peerRead.set(r.pid, r.id); if (S.active === r.pid) renderConv(); });
  sock.on('typing', t => { S.typing.set(t.pid, Date.now()); if (S.active === t.pid) renderTyping(); setTimeout(() => { if (S.active === t.pid) renderTyping(); }, 3200); });
  sock.on('presence', p => { const f = S.byPid.get(p.pid); if (f) { f.online = p.online; f.game = p.game; if (!p.online) f.seen = Date.now(); renderAll(); } });
  sock.on('friends', friendsSoon);
  sock.on('connect_error', e => { if (/로그인/.test(e.message || '')) { start(); } });
}
function isViewing(pid) { return S.active === pid && (S.open || S.roots.some(r => r.inline && r.el.offsetParent)) && document.visibilityState === 'visible'; }
const msgListeners = [];
function onMsg(m) {
  for (const fn of msgListeners) try { fn(m); } catch (e) {}
  const me = S.me && S.me.pid, peer = m.from === me ? m.to : m.from;
  const list = S.msgs.get(peer);
  if (list && !list.some(x => x.id === m.id)) { const i = list.findIndex(x => x.pend && x.body === m.body && m.from === me); if (i >= 0) list.splice(i, 1, m); else list.push(m); }
  const f = S.byPid.get(peer);
  if (!f) { friendsSoon(); return; }
  f.last = { body: m.body.slice(0, 80), at: m.at, mine: m.from === me };
  if (m.from !== me) { if (isViewing(peer)) { markRead(peer); } else { f.unread = (f.unread || 0) + 1; if (!S.open && S.opts.float) toastAll(f.name + ': ' + m.body.slice(0, 40)); } S.typing.delete(peer); }
  S.friends.sort((a, b) => ((b.last ? b.last.at : 0) - (a.last ? a.last.at : 0)) || (b.online - a.online));
  renderAll(); emit();
}
function markRead(pid) { const f = S.byPid.get(pid); if (f) f.unread = 0; if (S.sock && S.sock.connected) S.sock.emit('read', { pid }); else req('/read', { pid }); emit(); }
async function openConv(pid, quiet) {
  S.active = pid; S.view = 'chats'; for (const r of S.roots) r.menu = false;
  renderAll();
  const h = await req('/messages?pid=' + encodeURIComponent(pid));
  if (S.active !== pid) return;
  if (h.ok) { const pend = (S.msgs.get(pid) || []).filter(x => x.pend || x.fail); S.msgs.set(pid, h.list.concat(pend)); S.more.set(pid, !!h.more); S.peerRead.set(pid, h.peerRead || 0); }
  markRead(pid); renderConv(true); if (!quiet) focusInput();
}
async function loadOlder(pid) {
  const list = S.msgs.get(pid) || []; const first = list.find(x => x.id); if (!first) return;
  const h = await req('/messages?pid=' + encodeURIComponent(pid) + '&before=' + first.id);
  if (h.ok) { S.msgs.set(pid, h.list.concat(list)); S.more.set(pid, !!h.more); renderConv(false, true); }
}
let nonceN = 1;
function send(pid, body) {
  body = String(body || '').trim(); if (!body) return;
  if (body.length > 500) { body = body.slice(0, 500); toastAll('500자까지만 보내져요'); }
  const list = S.msgs.get(pid) || []; const nonce = nonceN++;
  const tmp = { nonce, from: S.me.pid, to: pid, body, at: Date.now(), pend: true }; list.push(tmp); S.msgs.set(pid, list); renderConv(true);
  const done = r => {
    const l = S.msgs.get(pid) || []; const i = l.indexOf(tmp);
    if (r && r.ok) { if (i >= 0) { if (l.some(x => x.id === r.msg.id)) l.splice(i, 1); else l.splice(i, 1, r.msg); } }
    else { tmp.pend = false; tmp.fail = true; toastAll((r && r.error) || '보내지 못했어요'); }
    renderConv(true);
  };
  if (S.sock && S.sock.connected) S.sock.timeout(8000).emit('send', { pid, body, nonce }, (err, r) => done(err ? { ok: false, error: '보내지 못했어요. 다시 눌러 보내 주세요.' } : r));
  else req('/send', { pid, body }).then(done);
}
async function act(a, target, label) {
  const r = await req('/friend/' + a, target);
  if (!r.ok) { toastAll(r.error || '잘 안 됐어요'); return r; }
  const nm = r.name || target.name || '';
  const msg = { request: r.state === 'ok' ? nm + '님과 친구가 됐어요' : nm + '님에게 친구 신청을 보냈어요', accept: nm + '님과 친구가 됐어요', decline: '친구 신청을 거절했어요', cancel: '친구 신청을 취소했어요', remove: '친구에서 삭제했어요', block: nm + '님을 차단했어요', unblock: '차단을 풀었어요' }[a];
  if (msg) toastAll(msg);
  if (a === 'remove' || a === 'block') { if (S.active === target.pid) S.active = null; }
  if (S.results) S.results = null, S.q && doSearch(S.q);
  await loadFriends(); return r;
}
let sTimer = 0;
async function doSearch(q) {
  S.q = q; if (!q.trim()) { S.results = null; renderAll(); return; }
  const r = await req('/search?q=' + encodeURIComponent(q.trim()));
  if (S.q !== q) return; S.results = r.ok ? r.list : []; renderAll();
}

// ---------------- 그리기 ----------------
function css() { if (document.getElementById('aigc-css')) return; const st = document.createElement('style'); st.id = 'aigc-css'; st.textContent = CSS; document.head.appendChild(st); }
function avHTML(p, size, dot) { return `<span class="aigc-avw"><span class="aigc-av" style="width:${size}px;height:${size}px">${faceHTML(p, size)}</span>${dot ? '<span class="aigc-on"></span>' : ''}</span>`; }
function renderAll() { for (const r of S.roots) renderRoot(r); for (const s of S.strips) renderStrip(s); }
// 입력칸(검색·메시지)은 한 번 만든 뒤 다시 만들지 않아요. 한글 조합(천지인 ㅅ→ㅎ 등)이 끊기지 않게
// 목록·머리 부분만 따로 다시 그려요.
function sigOf(R) { return [S.state, S.state === 'on' ? S.view : (S.err || ''), S.active || '', R.wide ? 1 : 0].join('|'); }
function renderRoot(R, force) {
  const el = R.el; R.wide = R.inline ? el.clientWidth >= 640 : false;
  el.classList.toggle('conv', !!S.active); el.classList.toggle('wide', R.wide);
  const sig = sigOf(R);
  if (force || sig !== R.sig || !el.firstChild) {
    R.sig = sig; R.menu = false;
    if (S.state !== 'on') {
      const msg = S.state === 'loading' ? '친구 목록을 불러오는 중…' : S.state === 'error' ? esc(S.err || '서버에 연결하지 못했어요. 잠시 후 다시 시도해요.') : 'AI게임장에 로그인하면<br>친구를 추가하고 바로 대화할 수 있어요.';
      el.innerHTML = (R.inline ? '' : `<button class="aigc-ib aigc-x" data-a="close">${ICON.x}</button>`) + `<div class="aigc-login">${msg}${S.state === 'need' ? '<button class="aigc-btn p" data-a="login" style="padding:10px 18px;font-size:14px">로그인하기</button>' : ''}</div>`;
      return;
    }
    const manage = S.view === 'manage', f = S.active && S.byPid.get(S.active);
    el.innerHTML = `<div class="aigc-list"><div class="aigc-top"></div>
      <div class="aigc-srch">${ICON.srch}<input ${manage ? 'data-a="search" placeholder="별명으로 친구 찾기"' : 'data-a="filter" placeholder="친구 이름 찾기"'} value="${esc(manage ? S.q : (R.filter || ''))}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></div>
      <div class="aigc-body"></div></div>
      <div class="aigc-conv">${f ? `<div class="aigc-chd"></div><div class="aigc-menu" style="display:none"><button data-a="remove" data-p="${f.pid}" data-n="${esc(f.name)}">친구 삭제</button><button class="r" data-a="block" data-p="${f.pid}" data-n="${esc(f.name)}">차단하기</button></div>
      <div class="aigc-msgs"></div><div class="aigc-typing"></div>
      <div class="aigc-cmp"><textarea rows="1" maxlength="500" placeholder="메시지를 입력하세요" data-a="input" enterkeyhint="send">${esc(R.draft && R.draft[f.pid] || '')}</textarea><button class="aigc-send" data-a="send" title="보내기">${ICON.send}</button></div>` : `<div class="aigc-ph">친구를 골라<br>대화를 시작해 보세요 💬</div>`}</div>` +
      '';
    const inp = el.querySelector('.aigc-srch input'); if (inp && R.focusSearch) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    R.focusSearch = false;
  }
  if (S.state !== 'on') return;
  const top = el.querySelector('.aigc-top'); if (top) top.innerHTML = topHTML(R);
  updateBody(R);
  const chd = el.querySelector('.aigc-chd'); if (chd) chd.innerHTML = chdHTML(R);
  renderConv(true);
}
function updateBody(R) { const b = R.el.querySelector('.aigc-body'); if (b) { const st = b.scrollTop; b.innerHTML = S.view === 'manage' ? manageHTML() : chatsHTML(R); b.scrollTop = st; } }
function topHTML(R) {
  const reqN = S.incoming.length;
  return `<div class="aigc-hd"><h3>친구</h3><button class="aigc-ib" data-a="manage" title="친구 관리">${ICON.add}${reqN ? '<span class="aigc-dot"></span>' : ''}</button>${R && !R.inline ? `<button class="aigc-ib" data-a="close" title="닫기">${ICON.x}</button>` : ''}</div>
  <div class="aigc-seg"><button data-a="v-chats" class="${S.view === 'chats' ? 'on' : ''}">대화</button><button data-a="v-manage" class="${S.view === 'manage' ? 'on' : ''}">친구 관리${reqN ? ' <span class="aigc-badge" style="height:16px;min-width:16px;font-size:10px">' + reqN + '</span>' : ''}</button></div>`;
}
function chatsHTML(R) {
  const reqN = S.incoming.length; let h = '';
  if (reqN) h += `<div class="aigc-banner" data-a="v-manage">🙋 친구 신청 ${reqN}개가 와 있어요</div>`;
  const fl = (R.filter || '').trim(); const list = fl ? S.friends.filter(f => f.name.includes(fl)) : S.friends;
  if (!S.friends.length) h += `<div class="aigc-empty"><b>아직 친구가 없어요</b>별명으로 친구를 찾아 신청해 보세요.<br><br><button class="aigc-btn p" data-a="v-manage" style="padding:9px 16px">친구 찾기</button></div>`;
  else if (!list.length) h += `<div class="aigc-empty" style="padding:16px 20px">"${esc(fl)}" 이름의 친구가 없어요.</div>`;
  for (const f of list) {
    const sub = f.last ? (f.last.mine ? '나: ' : '') + f.last.body : statusText(f);
    h += `<div class="aigc-row${S.active === f.pid ? ' on' : ''}" data-a="open" data-p="${f.pid}">${avHTML(f, 46, f.online)}<div class="aigc-mid"><div class="aigc-nm">${esc(f.name)}</div><div class="aigc-sub${!f.last && f.online ? ' g' : ''}">${esc(sub)}</div></div><div class="aigc-rt"><span class="aigc-tm">${f.last ? ago(f.last.at) : ''}</span>${f.unread ? `<span class="aigc-badge">${f.unread > 99 ? '99+' : f.unread}</span>` : ''}</div></div>`;
  }
  return h;
}
function manageHTML() {
  let h = '';
  if (S.results) {
    h += `<div class="aigc-sec">찾은 사람</div>`;
    if (!S.results.length) h += `<div class="aigc-empty" style="padding:12px 20px">찾지 못했어요. 상대가 AI게임장에 한 번 로그인해야 찾을 수 있어요.</div>`;
    for (const u of S.results) {
      const b = u.state === 'ok' ? `<button class="aigc-btn" data-a="open" data-p="${u.pid}">대화</button>` : u.state === 'req' ? `<button class="aigc-btn" data-a="cancel" data-p="${u.pid}">신청 취소</button>` : u.state === 'in' ? `<button class="aigc-btn p" data-a="accept" data-p="${u.pid}">수락</button>` : u.state === 'block' ? `<button class="aigc-btn" data-a="unblock" data-p="${u.pid}">차단 해제</button>` : `<button class="aigc-btn p" data-a="request" data-p="${u.pid}" data-n="${esc(u.name)}">친구 신청</button>`;
      h += `<div class="aigc-row" style="cursor:default">${avHTML(u, 40)}<div class="aigc-mid"><div class="aigc-nm">${esc(u.name)}</div><div class="aigc-sub">${u.state === 'ok' ? '친구' : u.state === 'req' ? '신청 보냄' : u.state === 'in' ? '나에게 신청함' : u.state === 'block' ? '차단함' : ''}</div></div><div class="aigc-acts">${b}</div></div>`;
    }
  }
  if (S.incoming.length) { h += `<div class="aigc-sec">받은 친구 신청 <span class="aigc-badge">${S.incoming.length}</span></div>`; for (const u of S.incoming) h += `<div class="aigc-row" style="cursor:default">${avHTML(u, 40)}<div class="aigc-mid"><div class="aigc-nm">${esc(u.name)}</div><div class="aigc-sub">${ago(u.at)}</div></div><div class="aigc-acts"><button class="aigc-btn p" data-a="accept" data-p="${u.pid}">수락</button><button class="aigc-btn" data-a="decline" data-p="${u.pid}">거절</button></div></div>`; }
  if (S.outgoing.length) { h += `<div class="aigc-sec">보낸 친구 신청</div>`; for (const u of S.outgoing) h += `<div class="aigc-row" style="cursor:default">${avHTML(u, 40)}<div class="aigc-mid"><div class="aigc-nm">${esc(u.name)}</div><div class="aigc-sub">수락을 기다리는 중</div></div><div class="aigc-acts"><button class="aigc-btn" data-a="cancel" data-p="${u.pid}">취소</button></div></div>`; }
  h += `<div class="aigc-sec">친구 ${S.friends.length}명</div>`;
  if (!S.friends.length) h += `<div class="aigc-empty" style="padding:10px 20px">위 칸에 별명을 넣어 친구를 찾아보세요.</div>`;
  for (const f of S.friends) h += `<div class="aigc-row" style="cursor:default">${avHTML(f, 40, f.online)}<div class="aigc-mid"><div class="aigc-nm">${esc(f.name)}</div><div class="aigc-sub${f.online ? ' g' : ''}">${esc(statusText(f))}</div></div><div class="aigc-acts"><button class="aigc-btn p" data-a="open" data-p="${f.pid}">대화</button><button class="aigc-btn" data-a="remove" data-p="${f.pid}" data-n="${esc(f.name)}">삭제</button><button class="aigc-btn r" data-a="block" data-p="${f.pid}" data-n="${esc(f.name)}">차단</button></div></div>`;
  h += `<div class="aigc-sec">차단한 사람</div>`;
  if (!S.blocked.length) h += `<div class="aigc-empty" style="padding:8px 20px;font-size:13px">차단한 사람이 없어요.</div>`;
  for (const u of S.blocked) h += `<div class="aigc-row" style="cursor:default">${avHTML(u, 40)}<div class="aigc-mid"><div class="aigc-nm">${esc(u.name)}</div><div class="aigc-sub">메시지와 친구 신청을 받지 않아요</div></div><div class="aigc-acts"><button class="aigc-btn" data-a="unblock" data-p="${u.pid}">차단 해제</button></div></div>`;
  return h;
}
function chdHTML(R) {
  const f = S.active && S.byPid.get(S.active); if (!f) return '';
  return `<button class="aigc-ib" data-a="back" title="뒤로">${ICON.back}</button>${avHTML(f, 38, f.online)}<div class="aigc-mid"><div class="aigc-nm">${esc(f.name)}</div><div class="aigc-sub${f.online ? ' g' : ''}">${esc(statusText(f))}</div></div><button class="aigc-ib" data-a="menu" title="더 보기">${ICON.more}</button>${R.inline ? '' : `<button class="aigc-ib" data-a="close" title="닫기">${ICON.x}</button>`}`;
}
function setMenu(R, v) { R.menu = v; const m = R.el.querySelector('.aigc-menu'); if (m) m.style.display = v ? 'block' : 'none'; }
function renderConv(stick, keep) {
  for (const R of S.roots) {
    const box = R.el.querySelector('.aigc-msgs'); if (!box || !S.active) continue;
    const pid = S.active, list = S.msgs.get(pid), me = S.me.pid, f = S.byPid.get(pid);
    const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60, oldH = box.scrollHeight, oldT = box.scrollTop;
    if (!list) { box.innerHTML = '<div class="aigc-day">불러오는 중…</div>'; continue; }
    let h = S.more.get(pid) ? '<button class="aigc-more" data-a="older">이전 메시지 더 보기</button>' : '';
    if (!list.length) h += `<div class="aigc-empty">${esc(f ? f.name : '')}님에게 첫 메시지를 보내 보세요!</div>`;
    let lastDay = '', lastMine = -1; list.forEach((m, i) => { if (m.from === me && m.id) lastMine = i; });
    const pr = S.peerRead.get(pid) || 0;
    list.forEach((m, i) => {
      const d = dayLabel(m.at); if (d !== lastDay) { h += `<div class="aigc-day">${d}</div>`; lastDay = d; }
      const mine = m.from === me, cls = 'aigc-m' + (mine ? ' me' : '') + (m.pend ? ' pend' : '') + (m.fail ? ' fail' : '');
      const next = list[i + 1], showAv = !mine && (!next || next.from !== m.from);
      const t = m.fail ? '<span style="color:#d0342a">못 보냄</span>' : m.pend ? '보내는 중' : hm(m.at) + (mine && i === lastMine && pr >= m.id ? ' · 읽음' : '');
      h += `<div class="${cls}"${m.fail ? ` data-a="retry" data-i="${i}"` : ''}>${!mine ? (showAv ? avHTML(f, 28) : '<span style="width:28px;flex:none"></span>') : ''}${mine ? `<span class="aigc-mt">${t}</span>` : ''}<div class="aigc-bb">${esc(m.body)}</div>${!mine ? `<span class="aigc-mt">${t}</span>` : ''}</div>`;
    });
    box.innerHTML = h;
    if (keep) box.scrollTop = box.scrollHeight - oldH + oldT; else if (stick || atBottom) box.scrollTop = box.scrollHeight;
  }
  renderTyping();
}
function renderTyping() { for (const R of S.roots) { const t = R.el.querySelector('.aigc-typing'); if (!t) continue; const at = S.typing.get(S.active); t.textContent = at && Date.now() - at < 3000 ? (S.byPid.get(S.active) || {}).name + '님이 입력하는 중…' : ''; } }
function focusInput() { for (const R of S.roots) { if (R.inline && !R.el.offsetParent) continue; const t = R.el.querySelector('.aigc-cmp textarea'); if (t && matchMedia('(pointer:fine)').matches) t.focus(); } }
function toastAll(t) {
  for (const R of S.roots) { if (R.inline && !R.el.offsetParent) continue; if (!R.inline && !S.open) continue; const d = document.createElement('div'); d.className = 'aigc-toast'; d.textContent = t; R.el.appendChild(d); setTimeout(() => d.remove(), 2300); return; }
  if (S.opts.float && fab) { const d = document.createElement('div'); d.className = 'aigc-toast'; d.style.cssText = 'position:fixed;bottom:80px;' + (S.opts.corner === 'right' ? 'right:12px;left:auto;transform:none' : 'left:12px;transform:none'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3000); }
}
function renderStrip(s) {
  const el = s.el;
  if (S.state !== 'on') { el.style.display = 'none'; return; }
  el.style.display = '';
  const list = S.friends.slice().sort((a, b) => (b.online - a.online) || a.name.localeCompare(b.name, 'ko'));
  el.innerHTML = `<div class="aigc-strip"><button class="aigc-st" data-a="add"><div class="plus">${ICON.add}</div><div class="n">친구 추가${S.incoming.length ? ' <span class="aigc-dot"></span>' : ''}</div></button>` +
    list.map(f => `<button class="aigc-st" data-p="${f.pid}">${avHTML(f, 62, f.online)}<div class="n">${esc(f.name)}</div><div class="s">${f.online ? esc(f.game || '접속 중') : ''}</div></button>`).join('') + '</div>';
}

// ---------------- 이벤트 ----------------
function bindRoot(R) {
  const el = R.el;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || !el.contains(b)) { if (R.menu && !e.target.closest('.aigc-menu')) setMenu(R, false); return; }
    const a = b.dataset.a, pid = b.dataset.p, name = b.dataset.n || '';
    if (a !== 'menu' && R.menu) setMenu(R, false);
    switch (a) {
      case 'open': openConv(pid); break;
      case 'back': S.active = null; renderAll(); break;
      case 'close': setOpen(false); break;
      case 'manage': S.view = S.view === 'manage' ? 'chats' : 'manage'; if (!root.matchMedia || el.clientWidth < 640) S.active = null; renderAll(); break;
      case 'v-chats': S.view = 'chats'; renderAll(); break;
      case 'v-manage': S.view = 'manage'; if (el.clientWidth < 640) S.active = null; renderAll(); break;
      case 'menu': setMenu(R, !R.menu); break;
      case 'send': { const t = el.querySelector('.aigc-cmp textarea'); if (t && t.value.trim()) { const v = t.value; if (R.composing) { t.blur(); R.composing = false; } send(S.active, v); t.value = ''; if (R.draft) delete R.draft[S.active]; t.style.height = ''; t.focus(); } break; }
      case 'older': loadOlder(S.active); break;
      case 'retry': { const list = S.msgs.get(S.active) || []; const m = list[+b.dataset.i]; if (m && m.fail) { list.splice(+b.dataset.i, 1); send(S.active, m.body); } break; }
      case 'login': if (S.opts.onLogin) S.opts.onLogin(); else location.href = LOBBY + '?auth=login&returnTo=' + encodeURIComponent(location.href.split('#')[0]); break;
      case 'request': act('request', { pid, name }); break;
      case 'accept': case 'decline': case 'cancel': case 'unblock': act(a, { pid }); break;
      case 'remove': if (confirm(name + '님을 친구에서 삭제할까요?')) act('remove', { pid, name }); break;
      case 'block': if (confirm(name + '님을 차단할까요?\n차단하면 친구에서도 빠지고, 서로 메시지와 친구 신청을 보낼 수 없어요.')) act('block', { pid, name }); break;
    }
  });
  el.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.a === 'filter') { R.filter = t.value; updateBody(R); }
    else if (t.dataset.a === 'search') { S.q = t.value; clearTimeout(sTimer); const v = t.value; sTimer = setTimeout(() => doSearch(v), 350); }
    else if (t.dataset.a === 'input') { R.draft = R.draft || {}; R.draft[S.active] = t.value; t.style.height = 'auto'; t.style.height = Math.min(110, t.scrollHeight) + 'px'; const now = Date.now(); if (S.sock && S.sock.connected && now - (R.typT || 0) > 2000) { R.typT = now; S.sock.emit('typing', { pid: S.active }); } }
  });
  el.addEventListener('compositionstart', () => { R.composing = true; });
  // 휴대폰 키보드의 '보내기/줄바꿈' 키 (조합 중이면 keydown 으로 안 와서 여기서 받아요)
  el.addEventListener('beforeinput', e => { if (e.target.dataset && e.target.dataset.a === 'input' && (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') && !S.shiftDown) { e.preventDefault(); setTimeout(() => { const b = el.querySelector('[data-a=send]'); if (b) b.click(); }, 0); } });
  el.addEventListener('compositionend', () => { R.composing = false; });
  el.addEventListener('keydown', e => {
    e.stopPropagation(); S.shiftDown = e.shiftKey;
    if (e.target.dataset && e.target.dataset.a === 'input' && e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229 && !R.composing) { e.preventDefault(); el.querySelector('[data-a=send]').click(); }
    if (e.target.dataset && e.target.dataset.a === 'search' && e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); clearTimeout(sTimer); doSearch(e.target.value); }
  });
  for (const ev of ['keyup', 'keypress', 'pointerdown', 'mousedown', 'touchstart', 'wheel']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  el.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('aigc-msgs') && e.target.scrollTop < 30 && S.more.get(S.active) && !R.loadingOld) { R.loadingOld = true; loadOlder(S.active).then(() => R.loadingOld = false); } }, true);
  if (root.ResizeObserver) new ResizeObserver(() => { const w = R.inline && el.clientWidth >= 640; if (w !== !!R.wide) renderRoot(R); }).observe(el);
}

// ---------------- 떠 있는 버튼 (게임용) ----------------
let fab = null, panel = null;
function renderFab() {
  if (!S.opts.float) return;
  if (!fab) {
    css(); fab = document.createElement('button'); fab.className = 'aigc-fab'; fab.title = '친구'; fab.setAttribute('aria-label', '친구');
    fab.style[S.opts.corner === 'right' ? 'right' : 'left'] = '16px';
    fab.addEventListener('click', e => { e.stopPropagation(); setOpen(!S.open); });
    for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'keydown']) fab.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    document.body.appendChild(fab);
  }
  fab.style.display = S.state === 'on' || S.state === 'loading' || S.open ? 'flex' : 'none';
  const n = unreadTotal() + S.incoming.length;
  fab.innerHTML = ICON.friends + (n ? `<span class="aigc-badge">${n > 99 ? '99+' : n}</span>` : '');
}
function setOpen(v) {
  if (!S.opts.float) return;
  S.open = v;
  if (v && !panel) { panel = document.createElement('div'); panel.className = 'aigc aigc-float'; panel.style[S.opts.corner === 'right' ? 'right' : 'left'] = '12px'; document.body.appendChild(panel); const R = { el: panel, inline: false }; S.roots.push(R); bindRoot(R); }
  if (panel) { panel.style.display = v ? 'flex' : 'none'; if (v) { renderRoot(S.roots.find(r => r.el === panel)); if (S.active) markRead(S.active); } }
  renderFab();
}

// ---------------- 밖에서 쓰는 함수 ----------------
const API_OBJ = {
  init(o) { o = o || {}; Object.assign(S.opts, o); css(); if (o.onChange) S.listeners.push(o.onChange); if (o.float) renderFab(); if (o.token !== undefined) this.setToken(o.token); else if (!S.lobbyTok) this.setToken(lobbyToken()); return this; },
  mount(el) { css(); el.classList.add('aigc'); const R = { el, inline: true }; S.roots.push(R); bindRoot(R); renderRoot(R); return this; },
  mountStrip(el, onPick) { css(); const s = { el }; S.strips.push(s); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'add') { S.view = 'manage'; S.active = null; renderAll(); if (onPick) onPick(null); else API_OBJ.open(); } else if (b.dataset.p) { if (onPick) onPick(b.dataset.p); openConv(b.dataset.p); } }); renderStrip(s); return this; },
  setToken(t) { t = t || null; if (t === S.lobbyTok && (S.state === 'on' || S.state === 'loading')) return; S.lobbyTok = t; if (!t) { stop(); S.state = 'need'; renderAll(); emit(); return; } start(); },
  open(pid) { if (S.opts.float) setOpen(true); if (pid) openConv(pid); else renderAll(); },
  close() { setOpen(false); },
  where(game) { S.opts.game = game || ''; if (S.sock && S.sock.connected) S.sock.emit('where', S.opts.game); },
  onChange(fn) { S.listeners.push(fn); },
  refresh() { if (S.state === 'on') { loadFriends(); renderAll(); } else if (S.lobbyTok) start(); },
  // ---- 화면 없이 데이터만 쓰기 (모든 게임이 같은 친구·대화 데이터를 써요) ----
  // 친구 초대 (예: 게임 안 우클릭 → 친구 초대): AIGChat.addFriend({ pid }) 또는 ({ name: '별명' })
  addFriend(t) { return act('request', typeof t === 'string' ? { pid: t } : t); },
  acceptFriend(pid) { return act('accept', { pid }); }, declineFriend(pid) { return act('decline', { pid }); },
  removeFriend(pid) { return act('remove', { pid }); }, block(pid) { return act('block', { pid }); }, unblock(pid) { return act('unblock', { pid }); },
  search(q) { return req('/search?q=' + encodeURIComponent(q)).then(r => r.ok ? r.list : []); },
  send(pid, text) { return new Promise(res => { if (S.state !== 'on') return res({ ok: false, error: 'need login' }); if (S.sock && S.sock.connected) S.sock.timeout(8000).emit('send', { pid, body: text }, (e, r) => res(e ? { ok: false } : r)); else req('/send', { pid, body: text }).then(res); }); },
  history(pid, before) { return req('/messages?pid=' + encodeURIComponent(pid) + (before ? '&before=' + before : '')); },
  onMessage(fn) { msgListeners.push(fn); },
  get requests() { return S.incoming.slice(); }, get blocked() { return S.blocked.slice(); },
  get state() { return S.state; }, get me() { return S.me; }, get friends() { return S.friends.slice(); }, get unread() { return unreadTotal(); }
};
root.AIGChat = API_OBJ;
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.active && (S.open || S.roots.some(r => r.inline && r.el.offsetParent))) markRead(S.active); });
// <script data-game="..."> 로 붙이면 떠 있는 버튼으로 바로 시작
if (SELF && SELF.dataset && SELF.dataset.game !== undefined) {
  const go = () => API_OBJ.init({ game: SELF.dataset.game || '', float: true, corner: SELF.dataset.corner || 'left' });
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
}
})(window);
