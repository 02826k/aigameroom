/* =====================================================================
 *  AI게임장 공용 ESC 메뉴  —  aigameroom/common/escmenu.js   (메뉴 v1)
 *  모든 게임이 같은 모양·같은 설정을 쓰도록 만든 공용 메뉴예요.
 *
 *  쓰는 법 (자세한 건 ESCMENU_README.txt):
 *    <script src="../common/escmenu.js"></script>
 *    AIGEscMenu.init({
 *      game: '키보드 달리기', version: 'v1',
 *      members: () => [{ name, face, vip, me, id }],  // 회원 탭 (face: 이미지 주소나 canvas, 없으면 글자)
 *      onFriend: m => {},          // 회원 옆 '친구 추가'
 *      onExit: () => {},           // [L] 나가기 (게임장으로)
 *      onRespawn: () => {},        // [R] 리스폰 (본진으로)
 *      onOpen: () => {}, onClose: () => {},
 *      onChange: (key, value) => {},   // 설정이 바뀔 때마다
 *      soundTypes: [{ id, n, vip }], isVip: () => false, onLocked: item => {},
 *      hide: ['keySound', ...],    // 이 게임에 없는 줄은 숨기기
 *      help: [['이동', 'WASD · 방향키'], ...]
 *    });
 *    AIGEscMenu.get('volMaster')  → 0~10
 *    AIGEscMenu.open() / close() / toggle() / isOpen()
 *  설정은 모든 게임이 같이 써요 (localStorage 'aig_esc_v1'). 키보드 소리처럼 게임마다 다른 건 게임 이름을 붙여 저장해요.
 * ===================================================================== */
(function (root) {
'use strict';
const MENU_VERSION = 1;
const STORE = 'aig_esc_v1';
const DEF = {
  volMaster: 8, volBgm: 5, volSfx: 8,
  keySound: 'creamy',
  gameChat: true, bubbles: true,
  quality: 1,            // 0 낮음 · 1 보통 · 2 높음
  maxFps: 1,             // 0 30 · 1 60 · 2 제한 없음
  shadows: true, trail: true,
  camSens: 5, camInvert: false,
  joySize: 1, joySide: 0, vibrate: true,   // joySize 0 작게 1 보통 2 크게 · joySide 0 왼쪽 1 오른쪽
  names: true, hideOthers: false,
  showFps: false
};
const PER_GAME = { keySound: 1 };
let S = Object.assign({}, DEF), O = {}, el = null, tab = 'set', opened = false, built = false;

function gameKey(k) { return (O.game || 'game') + ':' + k; }
function load() {
  let all = {}; try { all = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) {}
  for (const k in DEF) {
    const v = PER_GAME[k] ? all[gameKey(k)] : all[k];
    if (v !== undefined && typeof v === typeof DEF[k]) S[k] = v;
  }
}
function save() {
  let all = {}; try { all = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) {}
  for (const k in S) { if (PER_GAME[k]) all[gameKey(k)] = S[k]; else all[k] = S[k]; }
  try { localStorage.setItem(STORE, JSON.stringify(all)); } catch (e) {}
}
function set(k, v, quiet) {
  S[k] = v; save();
  if (k === 'fullscreen') return;
  if (!quiet && O.onChange) { try { O.onChange(k, v); } catch (e) { console.error(e); } }
  if (built) render();
}
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------------------------------------------------------------
//  모양 (금색 빛 테두리, 글자는 한 줄, 좌우 여백 넉넉하게)
// ---------------------------------------------------------------------
const CSS = `
.aigesc{position:fixed;inset:0;z-index:9000;display:none;align-items:center;justify-content:center;background:rgba(8,4,18,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);font-family:'Pretendard','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.aigesc.on{display:flex}
.aigesc *{box-sizing:border-box}
.aigesc .box{position:relative;width:min(880px,94vw);height:min(720px,92vh);display:flex;flex-direction:column;border-radius:22px;padding:3px;background:linear-gradient(135deg,#fff3b0,#e0a82a 22%,#7a5210 45%,#ffd45a 62%,#b07a14 80%,#fff1a8);background-size:300% 300%;animation:aigescGold 6s linear infinite;box-shadow:0 0 18px rgba(255,200,70,.55),0 0 46px rgba(255,170,40,.28),0 18px 60px rgba(0,0,0,.55)}
@keyframes aigescGold{0%{background-position:0% 50%}100%{background-position:300% 50%}}
.aigesc .in{flex:1;display:flex;flex-direction:column;min-height:0;border-radius:19px;background:linear-gradient(180deg,rgba(28,22,44,.97),rgba(16,12,28,.98));box-shadow:inset 0 0 0 1px rgba(255,220,120,.18),inset 0 0 30px rgba(255,190,60,.06);overflow:hidden}
.aigesc .tabs{display:flex;gap:6px;padding:14px 24px 0;border-bottom:1px solid rgba(255,215,110,.22)}
.aigesc .tab{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;height:48px;color:#b8b0c8;font-size:17px;font-weight:800;white-space:nowrap;cursor:pointer;border-bottom:3px solid transparent;transition:.15s}
.aigesc .tab:hover{color:#fff}
.aigesc .tab.sel{color:#ffe28a;border-bottom-color:#ffc83a;text-shadow:0 0 10px rgba(255,200,60,.55)}
.aigesc .body{flex:1;overflow-y:auto;overflow-x:hidden;padding:10px 28px 18px;scrollbar-width:thin;scrollbar-color:#c99a2e transparent;-webkit-overflow-scrolling:touch}
.aigesc .body::-webkit-scrollbar{width:6px}.aigesc .body::-webkit-scrollbar-thumb{background:#c99a2e;border-radius:3px}
.aigesc h3{margin:18px 4px 8px;color:#ffd970;font-size:18px;font-weight:900;white-space:nowrap;letter-spacing:.5px}
.aigesc .row{display:flex;align-items:center;gap:18px;min-height:56px;padding:6px 18px;margin:4px 0;border-radius:12px;background:rgba(255,255,255,.035);transition:background .12s}
.aigesc .row:hover{background:rgba(255,215,110,.08)}
.aigesc .lab{flex:0 1 38%;min-width:0;color:#f2eefa;font-size:16px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aigesc .ctl{flex:1 1 62%;min-width:0;display:flex;align-items:center;justify-content:flex-end;gap:10px}
.aigesc .arr{flex:0 0 auto;width:42px;height:42px;display:flex;align-items:center;justify-content:center;border-radius:10px;color:#fff;font-size:22px;font-weight:900;cursor:pointer;background:rgba(255,255,255,.06)}
.aigesc .arr:hover{background:rgba(255,215,110,.18);color:#ffe28a}
.aigesc .val{flex:1;min-width:0;text-align:center;color:#fff;font-size:16px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aigesc .val .lock{color:#ffc83a;font-size:13px;margin-left:6px}
.aigesc .bar{flex:1;min-width:0;display:flex;gap:4px;height:26px}
.aigesc .bar i{flex:1;border-radius:5px;background:rgba(255,255,255,.12);cursor:pointer}
.aigesc .bar i.f{background:linear-gradient(180deg,#fff6c8,#ffcf4a);box-shadow:0 0 6px rgba(255,200,60,.45)}
.aigesc .num{flex:0 0 auto;width:42px;text-align:center;color:#ffe28a;font-weight:900;font-size:16px}
.aigesc .seg{flex:1;min-width:0;display:flex;gap:6px}
.aigesc .seg b{flex:1;min-width:0;height:40px;display:flex;align-items:center;justify-content:center;border-radius:10px;background:rgba(255,255,255,.06);color:#c8c0d8;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px;cursor:pointer}
.aigesc .seg b.sel{background:linear-gradient(180deg,#ffe07a,#e0a82a);color:#2a1a00;box-shadow:0 0 10px rgba(255,200,60,.45)}
.aigesc .tog{position:relative;flex:0 0 auto;width:64px;height:34px;border-radius:17px;background:rgba(255,255,255,.14);cursor:pointer;transition:.15s}
.aigesc .tog::after{content:'';position:absolute;top:4px;left:4px;width:26px;height:26px;border-radius:50%;background:#d8d0e4;transition:.15s}
.aigesc .tog.on{background:linear-gradient(90deg,#e0a82a,#ffd45a);box-shadow:0 0 10px rgba(255,200,60,.5)}
.aigesc .tog.on::after{left:34px;background:#fff}
.aigesc .togt{flex:0 0 auto;width:44px;text-align:right;color:#c8c0d8;font-size:15px;font-weight:800;white-space:nowrap}
.aigesc .ver{margin:22px 0 4px;text-align:center;color:#8a82a0;font-size:13px;white-space:nowrap}
.aigesc .ver b{color:#ffd970}
.aigesc .mem{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;padding-top:10px}
.aigesc .mc{position:relative;display:flex;flex-direction:column;align-items:center;padding:14px 10px 12px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,215,110,.12)}
.aigesc .mc.me{border-color:rgba(255,215,110,.55);box-shadow:0 0 12px rgba(255,200,60,.2)}
.aigesc .face{width:78px;height:78px;border-radius:16px;overflow:hidden;background:#3a3350;display:flex;align-items:center;justify-content:center;color:#fff;font-size:32px;font-weight:900}
.aigesc .face img,.aigesc .face canvas{width:100%;height:100%;object-fit:cover;display:block}
.aigesc .mn{margin-top:10px;max-width:100%;color:#fff;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aigesc .mn .v{color:#ffc83a;margin-right:3px}
.aigesc .ms{margin-top:2px;color:#a098b4;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.aigesc .fr{margin-top:10px;height:34px;padding:0 14px;border-radius:10px;border:0;background:rgba(255,215,110,.16);color:#ffe28a;font-size:14px;font-weight:800;white-space:nowrap;cursor:pointer}
.aigesc .fr:hover{background:rgba(255,215,110,.3)}
.aigesc .fr.done{background:rgba(255,255,255,.06);color:#8a82a0;cursor:default}
.aigesc .cnt{margin:14px 4px 0;color:#ffd970;font-size:16px;font-weight:900;white-space:nowrap}
.aigesc .help{display:flex;align-items:center;gap:18px;min-height:50px;padding:6px 18px;margin:4px 0;border-radius:12px;background:rgba(255,255,255,.035)}
.aigesc .help .k{flex:0 0 auto;min-width:120px;color:#ffe28a;font-weight:900;font-size:15px;white-space:nowrap}
.aigesc .help .d{flex:1;min-width:0;color:#e8e4f2;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aigesc .foot{display:flex;gap:12px;padding:14px 24px 18px;border-top:1px solid rgba(255,215,110,.22)}
.aigesc .fb{flex:1;min-width:0;height:54px;display:flex;align-items:center;justify-content:center;gap:12px;border-radius:14px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.06);color:#fff;font-size:17px;font-weight:900;white-space:nowrap;cursor:pointer;transition:.12s}
.aigesc .fb:hover{background:rgba(255,255,255,.12)}
.aigesc .fb .kk{flex:0 0 auto;min-width:30px;height:30px;padding:0 5px;display:flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,.7);border-radius:7px;font-size:12px;font-weight:900}
.aigesc .fb.go{background:linear-gradient(180deg,#ffe07a,#d99a1e);color:#2a1a00;border-color:#fff0b0;box-shadow:0 0 16px rgba(255,200,60,.55)}
.aigesc .fb.go .kk{border-color:rgba(42,26,0,.7)}
.aigesc .x{position:absolute;top:-12px;right:-12px;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,#ffe07a,#d99a1e);color:#2a1a00;font-size:20px;font-weight:900;cursor:pointer;box-shadow:0 0 12px rgba(255,200,60,.6)}
.aigesc-toast{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:9100;padding:12px 22px;border-radius:14px;background:rgba(20,14,34,.95);border:1px solid #e0a82a;color:#ffe28a;font:800 16px 'Malgun Gothic',system-ui,sans-serif;white-space:nowrap;box-shadow:0 0 14px rgba(255,200,60,.4);pointer-events:none;transition:opacity .3s}
@media (max-width:640px){
 .aigesc .box{width:96vw;height:94vh}
 .aigesc .tabs{padding:8px 12px 0}.aigesc .tab{font-size:15px;height:42px}
 .aigesc .body{padding:8px 14px 14px}
 .aigesc .row{gap:10px;padding:4px 10px;min-height:50px}
 .aigesc .lab{font-size:14px;flex-basis:40%}
 .aigesc .val,.aigesc .seg b{font-size:13px}
 .aigesc .arr{width:34px;height:34px;font-size:18px}
 .aigesc .seg b{height:36px;padding:0 3px}
 .aigesc .num{width:30px;font-size:14px}
 .aigesc .tog{width:54px;height:30px}.aigesc .tog::after{width:22px;height:22px}.aigesc .tog.on::after{left:28px}
 .aigesc .togt{display:none}
 .aigesc .foot{gap:8px;padding:10px 12px 12px}
 .aigesc .fb{height:46px;font-size:14px;gap:6px}
 .aigesc .fb .kk{display:none}
 .aigesc .mem{grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}
 .aigesc .help .k{min-width:84px;font-size:13px}.aigesc .help .d{font-size:13px}
}
@media (max-height:480px){.aigesc .box{height:96vh}.aigesc .row{min-height:44px}.aigesc .foot{padding:8px 12px}.aigesc .fb{height:40px}}
`;

// ---------------------------------------------------------------------
//  줄 만들기
// ---------------------------------------------------------------------
const Q = ['낮음', '보통', '높음'], FPS = ['30', '60', '제한 없음'], JS = ['작게', '보통', '크게'], JSIDE = ['왼쪽', '오른쪽'];
function hidden(k) { return (O.hide || []).indexOf(k) >= 0; }
function rowSlider(k, lab) { if (hidden(k)) return ''; let b = ''; for (let i = 1; i <= 10; i++) b += `<i data-k="${k}" data-v="${i}" class="${S[k] >= i ? 'f' : ''}"></i>`;
  return `<div class="row"><div class="lab">${lab}</div><div class="ctl"><div class="arr" data-k="${k}" data-d="-1">−</div><div class="bar">${b}</div><div class="arr" data-k="${k}" data-d="1">+</div><div class="num">${S[k]}</div></div></div>`; }
function rowSeg(k, lab, list) { if (hidden(k)) return ''; return `<div class="row"><div class="lab">${lab}</div><div class="ctl"><div class="seg">${list.map((t, i) => `<b data-k="${k}" data-s="${i}" class="${S[k] === i ? 'sel' : ''}">${t}</b>`).join('')}</div></div></div>`; }
function rowTog(k, lab) { if (hidden(k)) return ''; return `<div class="row"><div class="lab">${lab}</div><div class="ctl"><div class="togt">${S[k] ? '켜기' : '끄기'}</div><div class="tog ${S[k] ? 'on' : ''}" data-k="${k}"></div></div></div>`; }
function rowPick(k, lab, list) { // ‹ 값 › (키보드 소리 종류)
  if (hidden(k) || !list || !list.length) return '';
  const it = list.find(x => x.id === S[k]) || list[0];
  return `<div class="row"><div class="lab">${lab}</div><div class="ctl"><div class="arr" data-p="${k}" data-d="-1">‹</div><div class="val">${esc(it.n)}${it.vip ? '<span class="lock">👑 VIP</span>' : ''}</div><div class="arr" data-p="${k}" data-d="1">›</div></div></div>`;
}
function fsOn() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function rowFs() { if (hidden('fullscreen')) return ''; const on = fsOn(); return `<div class="row"><div class="lab">전체 화면</div><div class="ctl"><div class="togt">${on ? '켜기' : '끄기'}</div><div class="tog ${on ? 'on' : ''}" data-fs="1"></div></div></div>`; }

function bodySet() {
  let h = '';
  h += '<h3>오디오</h3>' + rowSlider('volMaster', '전체 볼륨') + rowSlider('volBgm', '배경음악 볼륨') + rowSlider('volSfx', '효과음 볼륨') + rowPick('keySound', '키보드 소리 종류', O.soundTypes);
  h += '<h3>채팅</h3>' + rowTog('gameChat', '게임 채팅') + rowTog('bubbles', '머리 위 말풍선');
  h += '<h3>그래픽</h3>' + rowSeg('quality', '그래픽 품질', Q) + rowSeg('maxFps', '최대 프레임', FPS) + rowTog('shadows', '그림자') + rowTog('trail', O.trailName || '달리기 이펙트') + rowFs();
  h += '<h3>카메라</h3>' + rowSlider('camSens', '카메라 민감도') + rowTog('camInvert', '카메라 반전');
  h += '<h3>폰 조작</h3>' + rowSeg('joySize', '조이스틱 크기', JS) + rowSeg('joySide', '조이스틱 위치', JSIDE) + rowTog('vibrate', '진동');
  h += '<h3>보기</h3>' + rowTog('names', '사람 이름 표시') + rowTog('hideOthers', '다른 유저 숨기기') + rowTog('showFps', 'FPS 표시');
  h += `<div class="ver">${esc(O.game || '')} <b>${esc(O.version || 'v1')}</b> · 메뉴 v${MENU_VERSION}</div>`;
  return h;
}
function faceHtml(m) {
  if (m.face && typeof m.face === 'string') return `<img src="${esc(m.face)}" alt="">`;
  return esc(String(m.name || '?').slice(0, 1));
}
function bodyMem() {
  let list = []; try { list = (O.members && O.members()) || []; } catch (e) {}
  let h = `<div class="cnt">이 방에 있는 사람 ${list.length}명</div><div class="mem">`;
  list.forEach((m, i) => {
    h += `<div class="mc ${m.me ? 'me' : ''}"><div class="face" data-fi="${i}">${faceHtml(m)}</div><div class="mn">${m.vip ? '<span class="v">👑</span>' : ''}${esc(m.name)}</div><div class="ms">${esc(m.sub || '')}</div>`;
    if (m.me) h += `<button class="fr done">나</button>`;
    else if (O.onFriend) h += `<button class="fr ${m.asked ? 'done' : ''}" data-fr="${i}">${m.asked ? '요청 보냄' : '친구 추가'}</button>`;
    h += '</div>';
  });
  h += '</div>';
  el._mem = list;
  return h;
}
function bodyHelp() {
  let h = '<h3>조작</h3>';
  (O.help || []).forEach(r => { h += `<div class="help"><div class="k">${esc(r[0])}</div><div class="d">${esc(r[1])}</div></div>`; });
  h += '<h3>메뉴 단축키</h3><div class="help"><div class="k">ESC</div><div class="d">메뉴 열기 · 계속하기</div></div><div class="help"><div class="k">L</div><div class="d">나가기 (AI게임장으로)</div></div><div class="help"><div class="k">R</div><div class="d">리스폰</div></div>';
  h += `<div class="ver">${esc(O.game || '')} <b>${esc(O.version || 'v1')}</b> · 메뉴 v${MENU_VERSION}</div>`;
  return h;
}
function render() {
  if (!el) return;
  const b = el.querySelector('.body'), st = b.scrollTop;
  el.querySelectorAll('.tab').forEach(t => t.classList.toggle('sel', t.dataset.t === tab));
  b.innerHTML = tab === 'mem' ? bodyMem() : tab === 'help' ? bodyHelp() : bodySet();
  if (tab === 'mem') b.querySelectorAll('[data-fi]').forEach(f => { const m = el._mem[+f.dataset.fi]; if (m && m.face && m.face.tagName === 'CANVAS') { f.innerHTML = ''; const c = document.createElement('canvas'); c.width = m.face.width; c.height = m.face.height; c.getContext('2d').drawImage(m.face, 0, 0); f.appendChild(c); } });
  b.scrollTop = st;
}
function toast(t) {
  const d = document.createElement('div'); d.className = 'aigesc-toast'; d.textContent = t; document.body.appendChild(d);
  setTimeout(() => { d.style.opacity = '0'; }, 1500); setTimeout(() => d.remove(), 1900);
}
function pick(k, dir) {
  const list = O.soundTypes || []; if (!list.length) return;
  let i = list.findIndex(x => x.id === S[k]); if (i < 0) i = 0;
  const vip = O.isVip ? !!O.isVip() : false;
  for (let n = 0; n < list.length; n++) {
    i = (i + dir + list.length) % list.length;
    if (!list[i].vip || vip) { set(k, list[i].id); return; }
  }
}
function build() {
  if (built) return; built = true;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  el = document.createElement('div'); el.className = 'aigesc';
  el.innerHTML = `<div class="box"><div class="x" data-a="close">✕</div><div class="in">
    <div class="tabs"><div class="tab" data-t="mem">👥 회원</div><div class="tab" data-t="set">⚙️ 설정</div><div class="tab" data-t="help">❔ 도움말</div></div>
    <div class="body"></div>
    <div class="foot"><div class="fb" data-a="exit"><span class="kk">L</span>나가기</div><div class="fb" data-a="respawn"><span class="kk">R</span>리스폰</div><div class="fb go" data-a="close"><span class="kk">ESC</span>계속하기</div></div>
  </div></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-t],[data-a],[data-k],[data-p],[data-fs],[data-fr]');
    if (e.target === el) { close(); return; }
    if (!t) return;
    const d = t.dataset;
    if (d.t) { tab = d.t; render(); return; }
    if (d.a === 'close') { close(); return; }
    if (d.a === 'exit') { if (O.onExit) O.onExit(); return; }
    if (d.a === 'respawn') { close(); if (O.onRespawn) O.onRespawn(); return; }
    if (d.fr != null) { const m = el._mem && el._mem[+d.fr]; if (m && !m.asked && O.onFriend) { m.asked = true; t.classList.add('done'); t.textContent = '요청 보냄'; O.onFriend(m); } return; }
    if (d.fs) { try { if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const r = document.documentElement; (r.requestFullscreen || r.webkitRequestFullscreen).call(r); } } catch (err) {} setTimeout(render, 300); return; }
    if (d.p) { pick(d.p, +d.d); return; }
    if (d.k) {
      const k = d.k;
      if (d.v) set(k, +d.v);
      else if (d.d) set(k, Math.max(1, Math.min(10, S[k] + (+d.d))));
      else if (d.s != null) set(k, +d.s);
      else if (typeof S[k] === 'boolean') set(k, !S[k]);
    }
  });
  document.addEventListener('fullscreenchange', () => { if (opened) render(); });
}
function open(which) {
  build(); if (which) tab = which; opened = true; el.classList.add('on'); render();
  if (O.onOpen) try { O.onOpen(); } catch (e) {}
}
function close() { if (!opened) return; opened = false; el.classList.remove('on'); if (O.onClose) try { O.onClose(); } catch (e) {} }
function onKey(e) {
  const tag = (document.activeElement && document.activeElement.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.key === 'Escape') { e.preventDefault(); if (opened) close(); else if (!O.canOpen || O.canOpen()) open(); return; }
  if (!opened) return;
  const k = (e.key || '').toLowerCase();
  if (k === 'l' || k === 'ㅣ') { e.preventDefault(); if (O.onExit) O.onExit(); }
  else if (k === 'r' || k === 'ㄱ') { e.preventDefault(); close(); if (O.onRespawn) O.onRespawn(); }
}

root.AIGEscMenu = {
  VERSION: MENU_VERSION, DEFAULTS: DEF,
  init(opts) {
    O = opts || {}; load(); build();
    document.addEventListener('keydown', onKey, true);
    if (O.onChange) for (const k in S) { try { O.onChange(k, S[k]); } catch (e) {} }
    return root.AIGEscMenu;
  },
  get(k) { return S[k]; },
  all() { return Object.assign({}, S); },
  set(k, v) { set(k, v); },
  open, close, toggle() { opened ? close() : open(); }, isOpen() { return opened; },
  refresh() { if (opened) render(); },
  toast
};
})(typeof window !== 'undefined' ? window : globalThis);
