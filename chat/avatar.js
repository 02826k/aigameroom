/* =====================================================================
 *  AI게임장 대표 캐릭터 (공용)  —  aigameroom/chat/avatar.js
 *  저격수 게임의 블록 캐릭터를 기본으로, 꾸민 결과(JSON)를 3D로 만들어 줘요.
 *  다른 게임에서 쓰는 법 (three.js 가 먼저 있어야 해요):
 *    <script src="https://02826k.github.io/aigameroom/chat/avatar.js"></script>
 *    const data = await AIGAvatar.loadMine();          // 내 캐릭터 (AI게임장 로그인 필요, 실패하면 null)
 *    const av   = AIGAvatar.build(data);               // av.g 를 scene 에 add
 *    AIGAvatar.animate(av, time, 'walk');              // 매 프레임 (초 단위 시간)
 *  키 3.3 정도 (발바닥 y=0, 머리 꼭대기 y≈2.65), 앞쪽이 +z 예요. 저격수 캐릭터와 같은 크기·관절 이름.
 * ===================================================================== */
(function (root) {
'use strict';
const VERSION = 1;
const API = 'https://02826k.duckdns.org';
const CACHE_KEY = 'aig_avatar_cache_v1';

// ---------------------------------------------------------------------
//  아이템 목록 (모두 코드로 그린 블록 아이템, 전부 무료)
// ---------------------------------------------------------------------
const SKINS = ['#e8eef8', '#f9dcc4', '#f2c9a0', '#e0ac7e', '#c68a5a', '#9a6440', '#6a4028', '#ffd84a', '#8ad06a', '#7ab8ff', '#c9a0ff', '#ff9aa8'];
const PALETTE = ['#111111', '#3a3a44', '#8a8a96', '#e8e8ee', '#ffffff', '#5a3a1a', '#8a4a1a', '#c8401a', '#e0342a', '#ff6a8a', '#ff9ad0', '#b04aff',
  '#6a2aaa', '#2a2a8a', '#1f2f6a', '#2a5ad0', '#3aa8ff', '#2ad0c0', '#2a8a4a', '#6ad04a', '#c8e04a', '#ffd84a', '#ffa020', '#c0a070'];
const EYE_COLORS = { black: '#141414', brown: '#5a3216', blue: '#2a6ad8', green: '#2a9a4a', red: '#d0202a', purple: '#8a3ad0', gold: '#d8a010', sky: '#3ac8ff' };

const CAT = {
  hair: [
    { id: 'none', n: '없음' }, { id: 'spiky', n: '뾰족 머리', c: '#c8401a' }, { id: 'short', n: '짧은 머리', c: '#3a2a1a' },
    { id: 'twoblock', n: '투블럭', c: '#1a1a1a' }, { id: 'bowl', n: '바가지 머리', c: '#5a3a1a' }, { id: 'curly', n: '뽀글 머리', c: '#2a1a0a' },
    { id: 'mohawk', n: '닭벼슬 머리', c: '#e0342a' }, { id: 'side', n: '옆가르마', c: '#6a4a2a' }, { id: 'afro', n: '동글 아프로', c: '#1a1a1a' },
    { id: 'long', n: '긴 생머리', c: '#2a1a12' }, { id: 'bob', n: '단발', c: '#4a2a1a' }, { id: 'pony', n: '포니테일', c: '#8a4a1a' },
    { id: 'twin', n: '양갈래', c: '#f0c040' }, { id: 'bun', n: '똥머리', c: '#3a2a1a' }, { id: 'wave', n: '웨이브 긴머리', c: '#b05a8a' },
    { id: 'hime', n: '공주 머리', c: '#e8e8f4' }
  ],
  face: [
    { id: 'smile', n: '미소' }, { id: 'grin', n: '활짝 웃음' }, { id: 'wink', n: '윙크' }, { id: 'cool', n: '시크' },
    { id: 'wow', n: '깜짝' }, { id: 'sleepy', n: '졸림' }, { id: 'heart', n: '하트 눈' }, { id: 'angry', n: '화남' },
    { id: 'cat', n: '고양이 입' }, { id: 'star', n: '별 눈' }, { id: 'tongue', n: '메롱' }, { id: 'happy', n: '눈웃음' },
    { id: 'serious', n: '진지' }, { id: 'cry', n: '눈물' }, { id: 'robot', n: '로봇 얼굴' }, { id: 'dot', n: '점 눈' }
  ],
  top: [
    { id: 'tee', n: '기본 티셔츠', c: '#1f2f6a', p: 'logo', sl: 1 }, { id: 'stripe', n: '줄무늬 티', c: '#e8e8f0', c2: '#2a4aa0', p: 'stripe', sl: 1 },
    { id: 'hoodie', n: '후드티', c: '#6a6a7a', p: 'pocket', sl: 2, hood: 1 }, { id: 'shirt', n: '셔츠와 넥타이', c: '#f4f4f8', c2: '#c0202a', p: 'tie', sl: 2 },
    { id: 'suit', n: '정장', c: '#22242c', c2: '#c0202a', p: 'suit', sl: 2 }, { id: 'sport', n: '운동복', c: '#e0342a', p: 'sport', sl: 2 },
    { id: 'sweater', n: '하트 스웨터', c: '#e86aa0', p: 'heart', sl: 2 }, { id: 'tank', n: '민소매', c: '#f0f0f0', p: 'tank', sl: 0 },
    { id: 'jersey', n: '등번호 유니폼', c: '#2a8a4a', p: 'jersey', sl: 1 }, { id: 'star', n: '별 티셔츠', c: '#2a1a4a', p: 'star', sl: 1 },
    { id: 'blouse', n: '리본 블라우스', c: '#fff0f6', c2: '#ff4a8a', p: 'ribbon', sl: 1 }, { id: 'dress', n: '원피스', c: '#ff8ab0', p: 'belt', sl: 1, skirt: 1 },
    { id: 'armor', n: '기사 갑옷', c: '#9aa4b0', p: 'armor', sl: 2 }, { id: 'space', n: '우주복', c: '#f0f0f4', p: 'space', sl: 2 },
    { id: 'robe', n: '마법사 로브', c: '#4a2a8a', p: 'robe', sl: 2, skirt: 2 }, { id: 'overall', n: '멜빵 옷', c: '#3a6ad0', c2: '#ffd84a', p: 'overall', sl: 1 }
  ],
  bottom: [
    { id: 'jeans', n: '청바지', c: '#2a3a5a', k: 'pants' }, { id: 'black', n: '검정 바지', c: '#1a1a22', k: 'pants' },
    { id: 'white', n: '흰 바지', c: '#e8e8ee', k: 'pants' }, { id: 'jogger', n: '트레이닝 바지', c: '#3a3a4a', k: 'pants', line: 1 },
    { id: 'cargo', n: '카고 바지', c: '#6a6a3a', k: 'pants', pocket: 1 }, { id: 'shorts', n: '반바지', c: '#3a6aa0', k: 'shorts' },
    { id: 'skirt', n: '짧은 치마', c: '#2a2a3a', k: 'skirt' }, { id: 'pleat', n: '체크 치마', c: '#8a2a3a', k: 'skirt', check: 1 },
    { id: 'long', n: '긴 치마', c: '#6a8ac0', k: 'longskirt' }
  ],
  shoes: [
    { id: 'sneaker', n: '운동화', c: '#6a2a2a', k: 'sneaker' }, { id: 'white', n: '흰 운동화', c: '#f4f4f4', k: 'sneaker' },
    { id: 'hightop', n: '하이탑', c: '#e0342a', k: 'hightop' }, { id: 'boots', n: '부츠', c: '#4a2a1a', k: 'boots' },
    { id: 'dress', n: '구두', c: '#151515', k: 'dress' }, { id: 'sandal', n: '샌들', c: '#c08a4a', k: 'sandal' }, { id: 'none', n: '맨발', k: 'none' }
  ],
  hat: [
    { id: 'none', n: '없음' }, { id: 'cap', n: '야구 모자', c: '#2a5ad0' }, { id: 'beanie', n: '털 비니', c: '#e0a030' },
    { id: 'crown', n: '왕관', c: '#ffcf2a' }, { id: 'wizard', n: '마법사 모자', c: '#4a2a8a' }, { id: 'winter', n: '겨울 털모자', c: '#d0202a' },
    { id: 'bunny', n: '토끼 머리띠', c: '#ffffff' }, { id: 'phones', n: '헤드폰', c: '#e02a2a' }, { id: 'flower', n: '꽃핀', c: '#ff7ab0' },
    { id: 'helmet', n: '기사 투구', c: '#9aa4b0' }, { id: 'cowboy', n: '카우보이 모자', c: '#8a5a2a' }, { id: 'cat', n: '고양이 귀', c: '#2a2a2a' },
    { id: 'halo', n: '천사 고리', c: '#ffe14a' }, { id: 'horns', n: '악마 뿔', c: '#b01a1a' }, { id: 'tophat', n: '실크햇', c: '#151515' },
    { id: 'ribbon', n: '큰 리본', c: '#ff4a8a' }
  ],
  glasses: [
    { id: 'none', n: '없음' }, { id: 'round', n: '동그란 안경', c: '#222222' }, { id: 'sun', n: '보라 선글라스', c: '#3a2a8a' },
    { id: 'heart', n: '하트 선글라스', c: '#ff2a5a' }, { id: 'goggle', n: '고글', c: '#ff8a1a' }, { id: 'mono', n: '외알 안경', c: '#d8a010' },
    { id: 'star', n: '별 선글라스', c: '#ffd84a' }, { id: 'visor', n: '네온 바이저', c: '#2ad0ff' }, { id: 'pixel', n: '도트 선글라스', c: '#111111' }
  ],
  back: [
    { id: 'none', n: '없음' }, { id: 'angel', n: '천사 날개', c: '#ffffff' }, { id: 'devil', n: '악마 날개', c: '#5a0a1a' },
    { id: 'cape', n: '망토', c: '#c0202a' }, { id: 'bag', n: '책가방', c: '#2a8ad0' }, { id: 'guitar', n: '기타', c: '#d06a2a' },
    { id: 'jet', n: '제트팩', c: '#8a96a8' }, { id: 'sword', n: '등에 멘 검', c: '#c8d4e0' }, { id: 'butter', n: '나비 날개', c: '#ff8ad8' },
    { id: 'dragon', n: '용 날개', c: '#2a8a4a' }
  ],
  neck: [
    { id: 'none', n: '없음' }, { id: 'scarf', n: '목도리', c: '#c0202a' }, { id: 'chain', n: '금목걸이', c: '#ffcf2a' },
    { id: 'bow', n: '나비넥타이', c: '#151515' }, { id: 'medal', n: '금메달', c: '#ffcf2a' }, { id: 'pearl', n: '진주 목걸이', c: '#f4f0ff' },
    { id: 'bell', n: '방울 목걸이', c: '#e0342a' }
  ],
  pet: [
    { id: 'none', n: '없음' }, { id: 'bee', n: '꿀벌 친구', c: '#ffc21a' }, { id: 'chick', n: '병아리', c: '#ffe14a' },
    { id: 'dragon', n: '아기 용', c: '#3ac85a' }, { id: 'ghost', n: '꼬마 유령', c: '#f4f6ff' }, { id: 'slime', n: '말랑 슬라임', c: '#6ad04a' },
    { id: 'cloud', n: '뭉게 구름', c: '#ffffff' }, { id: 'robot', n: '꼬마 로봇', c: '#a8b4c4' }, { id: 'star', n: '반짝 별', c: '#ffe14a' }
  ],
  eye: Object.keys(EYE_COLORS).map((k, i) => ({ id: k, n: ['검은 눈', '갈색 눈', '파란 눈', '초록 눈', '빨간 눈', '보라 눈', '금빛 눈', '하늘 눈'][i], c: EYE_COLORS[k] })),
  blush: [{ id: 'none', n: '없음' }, { id: 'pink', n: '분홍 볼터치', c: '#ff7a9a' }, { id: 'peach', n: '복숭아 볼터치', c: '#ffa070' }, { id: 'red', n: '빨간 볼', c: '#ff3a4a' }],
  lip: [{ id: 'none', n: '없음' }, { id: 'red', n: '빨간 립', c: '#d01a2a' }, { id: 'pink', n: '분홍 립', c: '#ff5a9a' }, { id: 'purple', n: '보라 립', c: '#8a2aaa' }, { id: 'orange', n: '오렌지 립', c: '#ff7a2a' }],
  extra: [
    { id: 'none', n: '없음' }, { id: 'freckle', n: '주근깨' }, { id: 'bandage', n: '반창고' }, { id: 'star', n: '별 스티커' },
    { id: 'heart', n: '하트 스티커' }, { id: 'paint', n: '전사 페인트' }, { id: 'mole', n: '애교점' }, { id: 'lash', n: '긴 속눈썹' }
  ],
  anim: [
    { id: 'idle', n: '가만히 서기' }, { id: 'walk', n: '걷기' }, { id: 'run', n: '달리기' }, { id: 'wave', n: '손 흔들기' },
    { id: 'dance', n: '신나는 춤' }, { id: 'dance2', n: '옆걸음 춤' }, { id: 'jump', n: '깡충 뛰기' }, { id: 'clap', n: '박수' },
    { id: 'float', n: '공중 부양' }, { id: 'bow', n: '꾸벅 인사' }, { id: 'victory', n: '승리 포즈' }, { id: 'sit', n: '앉기' },
    { id: 'spin', n: '빙글빙글' }, { id: 'robot', n: '로봇 춤' }
  ],
  bg: [
    { id: 'studio', n: '블록 스튜디오' }, { id: 'sky', n: '맑은 하늘' }, { id: 'sunset', n: '노을' }, { id: 'night', n: '별밤' },
    { id: 'galaxy', n: '보라 은하' }, { id: 'sakura', n: '벚꽃' }, { id: 'ocean', n: '바닷속' }, { id: 'neon', n: '네온 도시' },
    { id: 'snow', n: '눈 오는 날' }, { id: 'desert', n: '사막' }, { id: 'forest', n: '숲속' }, { id: 'rainbow', n: '무지개' },
    { id: 'lava', n: '용암' }, { id: 'candy', n: '사탕 나라' }, { id: 'game', n: 'AI게임장' }
  ]
};
const SLOTS = Object.keys(CAT);
const COLOR_SLOTS = ['hair', 'top', 'bottom', 'shoes', 'hat', 'back', 'neck', 'pet'];
const byId = {}; for (const s of SLOTS) { byId[s] = {}; for (const it of CAT[s]) byId[s][it.id] = it; }

const DEFAULTS = {
  // 남자 기본 = 저격수 게임 캐릭터 그대로
  m: { v: 1, body: 'm', skin: '#e8eef8', face: 'smile', eye: 'black', hair: 'spiky', top: 'tee', bottom: 'jeans', shoes: 'sneaker',
    hat: 'none', glasses: 'none', back: 'none', neck: 'none', pet: 'none', blush: 'none', lip: 'none', extra: 'none', anim: 'idle', bg: 'studio', c: {} },
  f: { v: 1, body: 'f', skin: '#e8eef8', face: 'smile', eye: 'black', hair: 'long', top: 'blouse', bottom: 'skirt', shoes: 'white',
    hat: 'none', glasses: 'none', back: 'none', neck: 'none', pet: 'none', blush: 'pink', lip: 'none', extra: 'lash', anim: 'idle', bg: 'studio', c: { hair: '#5a3216', bottom: '#2a2a3a' } }
};
const PRESETS = [
  { id: 'sniper', n: '저격수', a: { body: 'm', hair: 'spiky', top: 'tee', bottom: 'jeans', shoes: 'sneaker', glasses: 'sun' } },
  { id: 'sniperf', n: '저격수 (여)', a: { body: 'f', hair: 'pony', top: 'tee', bottom: 'jeans', shoes: 'sneaker', glasses: 'sun', c: { hair: '#c8401a' } } },
  { id: 'student', n: '학생', a: { body: 'm', hair: 'short', top: 'shirt', bottom: 'black', shoes: 'white', back: 'bag', c: { top: '#f4f4f8', shirt: '#1f2f6a' } } },
  { id: 'schoolgirl', n: '여학생', a: { body: 'f', hair: 'bob', top: 'blouse', bottom: 'pleat', shoes: 'dress', back: 'bag', blush: 'pink', extra: 'lash', c: { back: '#ff7ab0' } } },
  { id: 'office', n: '회사원', a: { body: 'm', hair: 'side', top: 'suit', bottom: 'black', shoes: 'dress', glasses: 'round' } },
  { id: 'idol', n: '아이돌', a: { body: 'f', hair: 'twin', top: 'star', bottom: 'skirt', shoes: 'boots', hat: 'ribbon', face: 'wink', blush: 'pink', lip: 'pink', extra: 'star', anim: 'dance', bg: 'neon', c: { bottom: '#ff4a8a', shoes: '#ffffff' } } },
  { id: 'sporty', n: '운동왕', a: { body: 'm', hair: 'twoblock', top: 'sport', bottom: 'jogger', shoes: 'hightop', hat: 'cap', face: 'grin', anim: 'run', bg: 'sky' } },
  { id: 'knight', n: '기사', a: { body: 'm', hair: 'short', top: 'armor', bottom: 'black', shoes: 'boots', hat: 'helmet', back: 'cape', face: 'serious', bg: 'sunset' } },
  { id: 'witch', n: '마법사', a: { body: 'f', hair: 'wave', top: 'robe', bottom: 'long', shoes: 'boots', hat: 'wizard', pet: 'star', face: 'happy', anim: 'float', bg: 'galaxy', c: { bottom: '#2a1a4a', hair: '#b04aff' } } },
  { id: 'astro', n: '우주인', a: { body: 'm', hair: 'short', top: 'space', bottom: 'white', shoes: 'boots', back: 'jet', glasses: 'visor', pet: 'robot', anim: 'float', bg: 'night', c: { shoes: '#e8e8ee' } } },
  { id: 'angel', n: '천사', a: { body: 'f', hair: 'hime', top: 'dress', bottom: 'skirt', shoes: 'sandal', hat: 'halo', back: 'angel', face: 'happy', blush: 'pink', extra: 'lash', bg: 'sky', c: { top: '#ffffff', bottom: '#ffffff', hair: '#ffe8a0' } } },
  { id: 'devil', n: '꼬마 악마', a: { body: 'm', hair: 'mohawk', top: 'star', bottom: 'black', shoes: 'boots', hat: 'horns', back: 'devil', face: 'tongue', pet: 'ghost', bg: 'lava', c: { hair: '#1a1a1a', top: '#3a0a12' } } },
  { id: 'catgirl', n: '고양이 소녀', a: { body: 'f', hair: 'long', top: 'sweater', bottom: 'shorts', shoes: 'white', hat: 'cat', neck: 'bell', face: 'cat', blush: 'pink', extra: 'lash', pet: 'chick', bg: 'candy', c: { hair: '#2a2a2a' } } },
  { id: 'rocker', n: '락스타', a: { body: 'm', hair: 'afro', top: 'tank', bottom: 'cargo', shoes: 'hightop', glasses: 'star', back: 'guitar', neck: 'chain', face: 'grin', anim: 'dance2', bg: 'neon', c: { top: '#111111' } } },
  { id: 'farmer', n: '시골 농부', a: { body: 'm', hair: 'curly', top: 'overall', bottom: 'jeans', shoes: 'boots', hat: 'cowboy', extra: 'freckle', pet: 'chick', bg: 'forest' } },
  { id: 'dragonrider', n: '용 기사', a: { body: 'f', hair: 'pony', top: 'armor', bottom: 'black', shoes: 'boots', back: 'dragon', pet: 'dragon', extra: 'paint', face: 'serious', bg: 'lava', c: { hair: '#e8e8f4' } } }
];

// ---------------------------------------------------------------------
//  데이터 정리 (모르는 아이템은 기본값으로)
// ---------------------------------------------------------------------
const HEX = /^#[0-9a-fA-F]{6}$/;
function normalize(d) {
  d = d && typeof d === 'object' ? d : {};
  const body = d.body === 'f' ? 'f' : 'm';
  const def = DEFAULTS[body], out = { v: VERSION, body };
  out.skin = HEX.test(d.skin) ? d.skin.toLowerCase() : def.skin;
  for (const s of SLOTS) out[s] = (typeof d[s] === 'string' && byId[s][d[s]]) ? d[s] : def[s];
  out.c = {};
  const src = d.c && typeof d.c === 'object' ? d.c : {};
  for (const k of COLOR_SLOTS.concat(['shirt'])) if (HEX.test(src[k])) out.c[k] = src[k].toLowerCase();
  return out;
}
function fromPreset(p) {
  const a = p.a, base = JSON.parse(JSON.stringify(DEFAULTS[a.body || 'm']));
  for (const k of Object.keys(a)) if (k !== 'c') base[k] = a[k];
  base.c = Object.assign({}, a.c || {});
  if (!a.c || !a.c.hair) delete base.c.hair;
  for (const s of ['blush', 'lip', 'extra']) if (!(s in a)) base[s] = a.body === 'f' && s === 'extra' ? 'lash' : 'none';
  return normalize(base);
}
function itemOf(slot, id) { return byId[slot][id] || CAT[slot][0]; }
function colorOf(d, slot) { return (d.c && d.c[slot]) || itemOf(slot, d[slot]).c || '#888888'; }

// ---------------------------------------------------------------------
//  three.js 도우미
// ---------------------------------------------------------------------
let T = null, BOX = null;
const matCache = new Map(), texCache = new Map();
function need() {
  const t = root.THREE; if (!t) throw new Error('AIGAvatar: three.js 를 먼저 불러와 주세요');
  if (t !== T) { T = t; BOX = new T.BoxGeometry(1, 1, 1); matCache.clear(); texCache.clear(); }
}
function mat(c, o) {
  o = o || {}; const k = c + '|' + (o.e || '') + '|' + (o.op || '') + '|' + (o.ds ? 1 : 0);
  let m = matCache.get(k); if (m) return m;
  m = new T.MeshLambertMaterial({ color: new T.Color(c) });
  if (o.e) { m.emissive = new T.Color(o.e); m.emissiveIntensity = .9; }
  if (o.op) { m.transparent = true; m.opacity = o.op; m.depthWrite = o.op > .8; }
  if (o.ds) m.side = T.DoubleSide;
  matCache.set(k, m); return m;
}
function bx(p, w, h, d, c, x, y, z, o) { const m = new T.Mesh(BOX, typeof c === 'object' && c.isMaterial ? c : mat(c, o)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }
function pv(p, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; }
function shade(hex, f) { const c = new T.Color(hex); c.r = Math.min(1, c.r * f); c.g = Math.min(1, c.g * f); c.b = Math.min(1, c.b * f); return '#' + c.getHexString(); }
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(key, w, h, draw) {
  let t = texCache.get(key); if (t) return t;
  const c = cvs(w, h); draw(c.getContext('2d'), w, h);
  t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter;
  texCache.set(key, t); return t;
}
function texMat(key, w, h, draw) { const k = 'tm|' + key; let m = matCache.get(k); if (m) return m; m = new T.MeshLambertMaterial({ map: tex(key, w, h, draw) }); matCache.set(k, m); return m; }

// ---------------------------------------------------------------------
//  얼굴 그리기 (128×128, 머리 앞면)
// ---------------------------------------------------------------------
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function starPath(g, cx, cy, r1, r2, n) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / n; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); }
function heartPath(g, cx, cy, s) { g.beginPath(); g.moveTo(cx, cy + s * .9); g.bezierCurveTo(cx - s * 1.6, cy - s * .1, cx - s * .7, cy - s * 1.2, cx, cy - s * .35); g.bezierCurveTo(cx + s * .7, cy - s * 1.2, cx + s * 1.6, cy - s * .1, cx, cy + s * .9); g.closePath(); }
function drawFace(g, W, d) {
  const face = d.face, ec = EYE_COLORS[d.eye] || '#141414', F = d.body === 'f';
  const lipItem = itemOf('lip', d.lip), mc = lipItem.c || '#141414', lipOn = !!lipItem.c;
  g.fillStyle = d.skin; g.fillRect(0, 0, W, W);
  const EY = 54, EL = 40, ER = 88;
  // 볼터치 (눈·입보다 먼저)
  const bl = itemOf('blush', d.blush);
  if (bl.c) { g.fillStyle = bl.c; g.globalAlpha = .45; for (const x of [26, 102]) { g.beginPath(); g.ellipse(x, 78, 13, 8, 0, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
  if (d.extra === 'paint') { g.fillStyle = '#c0202a'; for (const x of [22, 96]) { g.fillRect(x, 66, 12, 4); g.fillRect(x, 74, 12, 4); } }
  if (d.extra === 'freckle') { g.fillStyle = '#a0603a'; for (const [x, y] of [[24, 70], [30, 74], [20, 75], [27, 79], [100, 70], [106, 75], [98, 76], [103, 80]]) g.fillRect(x, y, 3, 3); }
  const eyeShape = (x, big) => { const w = big ? 14 : 11, h = big ? 18 : 16; g.fillStyle = ec; rr(g, x - w / 2, EY - h / 2, w, h, 5); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - w / 2 + 2, EY - h / 2 + 2, 4, 5); };
  const closed = (x, up) => { g.strokeStyle = '#141414'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); if (up) { g.moveTo(x - 8, EY + 3); g.quadraticCurveTo(x, EY - 7, x + 8, EY + 3); } else { g.moveTo(x - 8, EY); g.lineTo(x + 8, EY); } g.stroke(); };
  const lashes = x => { g.strokeStyle = '#141414'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); const s = x < 64 ? -1 : 1; g.moveTo(x + s * 5, EY - 8); g.lineTo(x + s * 11, EY - 12); g.moveTo(x + s * 6, EY - 3); g.lineTo(x + s * 12, EY - 5); g.stroke(); };
  const brows = (tilt, y) => { g.strokeStyle = '#141414'; g.lineWidth = 4; g.lineCap = 'round'; for (const x of [EL, ER]) { const s = x < 64 ? 1 : -1; g.beginPath(); g.moveTo(x - 10, (y || EY - 16) - tilt * s * 4); g.lineTo(x + 10, (y || EY - 16) + tilt * s * 4); g.stroke(); } };
  const mouthArc = (r, a0, a1, y) => { g.strokeStyle = mc; g.lineWidth = lipOn ? 6 : 4; g.lineCap = 'round'; g.beginPath(); g.arc(64, y || 76, r, a0, a1); g.stroke(); };
  const openMouth = (y, w, h) => { g.fillStyle = lipOn ? mc : '#3a0f12'; g.beginPath(); g.moveTo(64 - w, y); g.quadraticCurveTo(64, y + h * 2, 64 + w, y); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(64 - w * .6, y, w * 1.2, 4); };
  let lashOK = true;
  switch (face) {
    case 'grin': eyeShape(EL); eyeShape(ER); openMouth(76, 18, 13); break;
    case 'wink': closed(EL, true); eyeShape(ER); mouthArc(12, .15 * Math.PI, .85 * Math.PI, 70); lashOK = false; break;
    case 'cool': for (const x of [EL, ER]) { g.fillStyle = ec; g.fillRect(x - 7, EY - 2, 14, 9); } brows(0, EY - 9); g.strokeStyle = mc; g.lineWidth = lipOn ? 6 : 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(54, 84); g.lineTo(76, 79); g.stroke(); lashOK = false; break;
    case 'wow': for (const x of [EL, ER]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, EY, 10, 0, 7); g.fill(); g.fillStyle = ec; g.beginPath(); g.arc(x, EY, 6, 0, 7); g.fill(); } g.fillStyle = lipOn ? mc : '#3a0f12'; g.beginPath(); g.ellipse(64, 86, 7, 9, 0, 0, 7); g.fill(); break;
    case 'sleepy': closed(EL); closed(ER); mouthArc(6, .2 * Math.PI, .8 * Math.PI, 80); g.fillStyle = '#7ab8ff'; g.font = 'bold 20px sans-serif'; g.fillText('z', 98, 34); lashOK = false; break;
    case 'heart': for (const x of [EL, ER]) { g.fillStyle = '#ff2a5a'; heartPath(g, x, EY, 10); g.fill(); } mouthArc(12, .15 * Math.PI, .85 * Math.PI, 72); lashOK = false; break;
    case 'angry': eyeShape(EL); eyeShape(ER); brows(1.3); mouthArc(12, 1.2 * Math.PI, 1.8 * Math.PI, 96); break;
    case 'cat': eyeShape(EL); eyeShape(ER); g.strokeStyle = mc; g.lineWidth = lipOn ? 5 : 4; g.lineCap = 'round'; g.beginPath(); g.arc(57, 78, 7, .1 * Math.PI, .95 * Math.PI); g.moveTo(78, 79); g.arc(71, 78, 7, .05 * Math.PI, .9 * Math.PI); g.stroke(); break;
    case 'star': for (const x of [EL, ER]) { g.fillStyle = '#ffc21a'; starPath(g, x, EY, 12, 5, 5); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 2; g.stroke(); } openMouth(76, 14, 10); lashOK = false; break;
    case 'tongue': closed(EL, true); eyeShape(ER); mouthArc(12, .1 * Math.PI, .9 * Math.PI, 72); g.fillStyle = '#ff6a8a'; rr(g, 60, 82, 12, 13, 6); g.fill(); lashOK = false; break;
    case 'happy': closed(EL, true); closed(ER, true); openMouth(74, 14, 11); lashOK = false; break;
    case 'serious': eyeShape(EL); eyeShape(ER); brows(.7); g.strokeStyle = mc; g.lineWidth = lipOn ? 6 : 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(54, 84); g.lineTo(74, 84); g.stroke(); break;
    case 'cry': eyeShape(EL); eyeShape(ER); g.fillStyle = '#5ab8ff'; for (const x of [EL, ER]) { rr(g, x - 3, EY + 10, 6, 26, 3); g.fill(); } mouthArc(10, 1.15 * Math.PI, 1.85 * Math.PI, 96); break;
    case 'robot': g.fillStyle = '#222'; rr(g, 22, 40, 84, 30, 6); g.fill(); g.fillStyle = '#3affb0'; for (const x of [EL, ER]) g.fillRect(x - 9, EY - 4, 18, 8); g.fillStyle = '#555'; for (let i = 0; i < 5; i++) g.fillRect(44 + i * 9, 82, 5, 10); lashOK = false; break;
    case 'dot': g.fillStyle = ec; for (const x of [EL + 2, ER - 2]) { g.beginPath(); g.arc(x, EY, 5, 0, 7); g.fill(); } mouthArc(8, .2 * Math.PI, .8 * Math.PI, 74); break;
    default: eyeShape(EL); eyeShape(ER); mouthArc(13, .2 * Math.PI, .8 * Math.PI, 70);
  }
  if (lashOK && (d.extra === 'lash' || (F && d.extra === 'lash'))) { lashes(EL); lashes(ER); }
  if (d.extra === 'bandage') { g.save(); g.translate(98, 82); g.rotate(-.5); g.fillStyle = '#f0c890'; rr(g, -14, -5, 28, 10, 3); g.fill(); g.fillStyle = '#e0a870'; g.fillRect(-4, -5, 8, 10); g.restore(); }
  if (d.extra === 'star') { g.fillStyle = '#ffc21a'; starPath(g, 100, 80, 9, 4, 5); g.fill(); }
  if (d.extra === 'heart') { g.fillStyle = '#ff3a6a'; heartPath(g, 100, 80, 7); g.fill(); }
  if (d.extra === 'mole') { g.fillStyle = '#3a2016'; g.beginPath(); g.arc(84, 86, 2.5, 0, 7); g.fill(); }
}
function headMats(d) {
  const key = ['face', d.skin, d.face, d.eye, d.blush, d.lip, d.extra, d.body].join('|');
  const s = mat(d.skin);
  return [s, s, s, s, texMat(key, 128, 128, (g, W) => drawFace(g, W, d)), s];
}

// ---------------------------------------------------------------------
//  옷 무늬 (128×128, 몸통 앞면)
// ---------------------------------------------------------------------
function drawTop(g, W, it, c, c2, skin, back) {
  g.fillStyle = c; g.fillRect(0, 0, W, W);
  const dk = shade(c, .72), lt = shade(c, 1.25);
  switch (it.p) {
    case 'logo': if (!back) { g.fillStyle = '#ffffff'; g.fillRect(45, 14, 38, 58); g.fillStyle = c; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('AI', 64, 50); } break;
    case 'stripe': g.fillStyle = c2; for (let y = 8; y < W; y += 24) g.fillRect(0, y, W, 11); break;
    case 'pocket': if (!back) { g.fillStyle = dk; rr(g, 30, 70, 68, 36, 8); g.fill(); g.fillStyle = '#e8e8ee'; g.fillRect(50, 4, 4, 38); g.fillRect(74, 4, 4, 38); } break;
    case 'tie': if (!back) { g.fillStyle = '#d8d8e0'; g.beginPath(); g.moveTo(40, 0); g.lineTo(64, 20); g.lineTo(88, 0); g.fill(); g.fillStyle = c2; g.beginPath(); g.moveTo(58, 14); g.lineTo(70, 14); g.lineTo(74, 92); g.lineTo(64, 106); g.lineTo(54, 92); g.closePath(); g.fill(); } break;
    case 'suit': if (!back) { g.fillStyle = '#f4f4f8'; g.beginPath(); g.moveTo(42, 0); g.lineTo(86, 0); g.lineTo(64, 70); g.closePath(); g.fill(); g.fillStyle = c2; g.beginPath(); g.moveTo(60, 8); g.lineTo(68, 8); g.lineTo(71, 58); g.lineTo(64, 68); g.lineTo(57, 58); g.closePath(); g.fill(); g.fillStyle = '#d8b030'; g.fillRect(62, 84, 5, 5); g.fillRect(62, 104, 5, 5); } break;
    case 'sport': g.fillStyle = '#ffffff'; g.fillRect(6, 0, 10, W); g.fillRect(112, 0, 10, W); if (!back) { g.fillStyle = '#ffffff'; g.fillRect(62, 0, 4, W); } break;
    case 'heart': g.fillStyle = shade(c, .85); for (let y = 0; y < W; y += 8) g.fillRect(0, y, W, 2); if (!back) { g.fillStyle = '#ffffff'; heartPath(g, 64, 62, 22); g.fill(); g.fillStyle = '#ff2a5a'; heartPath(g, 64, 62, 15); g.fill(); } break;
    case 'tank': if (!back) { g.fillStyle = skin; g.beginPath(); g.arc(64, 0, 26, 0, Math.PI); g.fill(); } break;
    case 'jersey': g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 8); g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.fillText('10', 64, back ? 90 : 84); break;
    case 'star': g.fillStyle = '#ffd84a'; if (!back) { starPath(g, 64, 60, 34, 14, 5); g.fill(); } for (const [x, y] of [[18, 20], [108, 100], [22, 108], [104, 22]]) { starPath(g, x, y, 7, 3, 5); g.fill(); } break;
    case 'ribbon': if (!back) { g.fillStyle = c2; g.beginPath(); g.moveTo(64, 20); g.lineTo(38, 6); g.lineTo(38, 34); g.closePath(); g.fill(); g.beginPath(); g.moveTo(64, 20); g.lineTo(90, 6); g.lineTo(90, 34); g.closePath(); g.fill(); g.fillRect(58, 14, 12, 12); g.fillStyle = shade(c, .9); for (const y of [50, 74, 98]) { g.beginPath(); g.arc(64, y, 4, 0, 7); g.fill(); } } break;
    case 'belt': g.fillStyle = dk; g.fillRect(0, 96, W, 12); g.fillStyle = '#ffffff'; if (!back) { g.beginPath(); g.arc(64, 30, 8, 0, 7); g.fill(); } break;
    case 'armor': g.fillStyle = lt; g.fillRect(10, 10, 108, 50); g.fillStyle = dk; g.fillRect(10, 64, 108, 6); g.fillRect(0, 100, W, 8); g.fillStyle = '#e8eef4'; for (const [x, y] of [[16, 16], [106, 16], [16, 50], [106, 50]]) g.fillRect(x, y, 6, 6); if (!back) { g.fillStyle = '#d8a010'; g.fillRect(58, 20, 12, 34); g.fillRect(46, 30, 36, 10); } break;
    case 'space': g.fillStyle = '#d0d4dc'; g.fillRect(0, 96, W, 10); if (!back) { g.fillStyle = '#3a4a6a'; rr(g, 36, 30, 56, 40, 6); g.fill(); g.fillStyle = '#ff3a3a'; g.fillRect(44, 40, 10, 8); g.fillStyle = '#3aff8a'; g.fillRect(60, 40, 10, 8); g.fillStyle = '#3ab8ff'; g.fillRect(76, 40, 8, 8); g.fillStyle = '#ffd84a'; g.fillRect(44, 54, 40, 6); } else { g.fillStyle = '#b0b8c8'; g.fillRect(30, 20, 68, 70); } break;
    case 'robe': g.fillStyle = '#ffd84a'; g.fillRect(56, 0, 16, W); if (!back) { for (const [x, y] of [[24, 30], [100, 70], [30, 100]]) { starPath(g, x, y, 8, 3, 5); g.fill(); } } break;
    case 'overall': g.fillStyle = c2; g.fillRect(0, 0, W, 34); if (!back) { g.fillStyle = c; g.fillRect(18, 0, 14, 34); g.fillRect(96, 0, 14, 34); g.fillStyle = '#ffd84a'; g.fillRect(22, 30, 8, 8); g.fillRect(98, 30, 8, 8); g.fillStyle = dk; rr(g, 42, 52, 44, 30, 4); g.fill(); } else { g.fillStyle = c; g.fillRect(18, 0, 14, 34); g.fillRect(96, 0, 14, 34); } break;
  }
}
function topMats(it, c, c2, skin) {
  const key = ['top', it.id, c, c2, skin].join('|'), s = mat(c);
  const front = texMat(key + '|f', 128, 128, (g, W) => drawTop(g, W, it, c, c2, skin, false));
  const back = texMat(key + '|b', 128, 128, (g, W) => drawTop(g, W, it, c, c2, skin, true));
  const side = it.p === 'stripe' || it.p === 'heart' ? texMat(key + '|s', 64, 128, (g, W, H) => { drawTop(g, 128, it, c, c2, skin, true); }) : (it.p === 'overall' ? mat(c2) : s);
  return [side, side, s, s, front, back];
}
function bottomMat(it, c) {
  if (it.check) return texMat('chk|' + c, 64, 64, (g) => { g.fillStyle = c; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 64; i += 16) { g.fillRect(i, 0, 6, 64); g.fillRect(0, i, 64, 6); } g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 8; i < 64; i += 16) { g.fillRect(i, 0, 2, 64); g.fillRect(0, i, 64, 2); } });
  if (it.line) return texMat('line|' + c, 64, 64, (g) => { g.fillStyle = c; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 8, 64); });
  return mat(c);
}

// ---------------------------------------------------------------------
//  캐릭터 만들기
// ---------------------------------------------------------------------
function build(data, opts) {
  need(); opts = opts || {};
  const d = normalize(data), F = d.body === 'f', skin = d.skin;
  const g = new T.Group(), P = { g, data: d, wings: [], extras: [], version: VERSION };
  g.name = 'AIGAvatar';
  P.rig = pv(g, 0, 0, 0);
  const top = itemOf('top', d.top), bot = itemOf('bottom', d.bottom), sh = itemOf('shoes', d.shoes);
  const topC = colorOf(d, 'top'), topC2 = (d.c && d.c.shirt) || top.c2 || '#ffffff', botC = colorOf(d, 'bottom'), shC = colorOf(d, 'shoes');
  const lw = F ? .44 : .48, hx = F ? .23 : .25, tw = F ? .9 : 1, aw = F ? .42 : .48;
  const legSkin = bot.k === 'skirt' || bot.k === 'longskirt';
  const legM = legSkin ? mat(skin) : bottomMat(bot, botC);
  // 다리
  for (const sx of [-1, 1]) {
    const hip = pv(P.rig, sx * hx, 1, 0); P[sx < 0 ? 'hipL' : 'hipR'] = hip;
    if (bot.k === 'shorts') { bx(hip, lw + .02, .42, .52, bottomMat(bot, botC), 0, -.21, 0); bx(hip, lw - .02, .58, .46, skin, 0, -.71, 0); }
    else if (legSkin) bx(hip, lw - .02, 1, .46, skin, 0, -.5, 0);
    else { const m = bx(hip, lw, 1, .5, legM, 0, -.5, 0); if (bot.pocket) bx(hip, .08, .26, .2, shade(botC, .8), sx * (lw / 2 + .02), -.5, 0); }
    // 신발
    const k = sh.k;
    if (k === 'sneaker') { bx(hip, lw + .02, .18, .56, shC, 0, -.92, .03); bx(hip, lw + .04, .05, .6, '#f4f4f4', 0, -.985, .04); }
    else if (k === 'hightop') { bx(hip, lw + .03, .32, .56, shC, 0, -.85, .03); bx(hip, lw + .05, .06, .6, '#f4f4f4', 0, -.98, .04); bx(hip, lw * .6, .1, .04, '#ffffff', 0, -.86, .32); }
    else if (k === 'boots') { bx(hip, lw + .04, .42, .54, shC, 0, -.8, .02); bx(hip, lw + .06, .06, .6, shade(shC, .6), 0, -.98, .05); }
    else if (k === 'dress') { bx(hip, lw + .02, .14, .58, shC, 0, -.94, .05); bx(hip, lw * .5, .05, .1, '#ffffff', 0, -.85, .34); }
    else if (k === 'sandal') { bx(hip, lw + .04, .05, .6, shC, 0, -.98, .05); bx(hip, lw + .03, .05, .1, shC, 0, -.9, .18); }
  }
  // 치마
  if (bot.k === 'skirt') { bx(P.rig, tw + .04, .32, .58, bottomMat(bot, botC), 0, .92, 0); bx(P.rig, tw + .16, .2, .7, bottomMat(bot, botC), 0, .7, 0); }
  if (bot.k === 'longskirt') { bx(P.rig, tw + .04, .4, .58, botC, 0, .86, 0); bx(P.rig, tw + .2, .38, .72, botC, 0, .5, 0); bx(P.rig, tw + .32, .26, .84, shade(botC, .9), 0, .2, 0); }
  // 몸통
  const torso = pv(P.rig, 0, 1, 0); P.torso = torso;
  const tb = new T.Mesh(BOX, topMats(top, topC, topC2, skin)); tb.scale.set(tw, 1, .5); tb.position.set(0, .5, 0); tb.castShadow = true; torso.add(tb);
  if (top.skirt === 1) { bx(torso, tw + .1, .36, .62, topC, 0, -.12, 0); bx(torso, tw + .22, .22, .74, shade(topC, .92), 0, -.38, 0); }
  if (top.skirt === 2) { bx(torso, tw + .1, .5, .6, topC, 0, -.2, 0); bx(torso, tw + .26, .5, .76, shade(topC, .9), 0, -.66, 0); }
  if (top.hood) { bx(torso, .74, .26, .3, shade(topC, .85), 0, 1.02, -.32); }
  if (top.p === 'armor') for (const sx of [-1, 1]) bx(torso, .56, .2, .6, shade(topC, 1.15), sx * (tw / 2 + .2), .98, 0);
  // 팔 (sl: 0 민소매, 1 반팔, 2 긴팔)
  const sleeve = top.sl;
  for (const sx of [-1, 1]) {
    const s = pv(torso, sx * (tw / 2 + aw / 2 + .01), .95, 0); P[sx < 0 ? 'shL' : 'shR'] = s;
    bx(s, aw, .45, .5, sleeve >= 1 ? topC : skin, 0, -.22, 0);
    if (sleeve === 2) { bx(s, aw - .02, .4, .48, topC, 0, -.65, 0); bx(s, aw - .06, .16, .44, skin, 0, -.92, 0); if (top.p === 'sport') bx(s, .06, .8, .5, '#ffffff', sx * (aw / 2), -.45, 0); }
    else bx(s, aw - .02, .55, .48, skin, 0, -.72, 0);
  }
  P.handR = pv(P.shR, 0, -.95, .05); P.handL = pv(P.shL, 0, -.95, .05); P.gunMount = P.handR;
  // 머리
  const head = pv(torso, 0, 1.31, 0); P.head = head;
  const hm = new T.Mesh(BOX, headMats(d)); hm.scale.set(.62, .62, .62); hm.castShadow = true; head.add(hm);
  buildHair(head, d.hair, colorOf(d, 'hair'), d.hat !== 'none');
  buildHat(P, head, d.hat, colorOf(d, 'hat'));
  buildGlasses(head, d.glasses, colorOf(d, 'glasses'));
  buildNeck(torso, d.neck, colorOf(d, 'neck'), tw);
  P.back = pv(torso, 0, .72, -.26); buildBack(P, d.back, colorOf(d, 'back'));
  if (d.pet !== 'none') { P.pet = pv(g, -1.15, 2.6, -.3); buildPet(P, P.pet, d.pet, colorOf(d, 'pet')); }
  P.height = 2.65;
  if (opts.shadow === false) g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return P;
}

function buildHair(h, id, c, hasHat) {
  const dk = shade(c, .8);
  const cap = (y, hh) => bx(h, .68, hh || .22, .68, c, 0, y || .36, -.02);
  const backH = (hh, y) => bx(h, .68, hh, .15, c, 0, y, -.32);
  switch (id) {
    case 'spiky': cap(); backH(.5, .12); if (!hasHat) for (let i = 0; i < 5; i++) { const s = bx(h, .2, .36, .2, c, -.24 + i * .12, .55, -.1 + (i % 2) * .12); s.rotation.z = (i - 2) * .3; s.rotation.x = -.3; } break;
    case 'short': cap(.35, .18); backH(.4, .1); for (const sx of [-1, 1]) bx(h, .06, .26, .5, c, sx * .33, .14, -.06); bx(h, .66, .1, .1, c, 0, .26, .3); break;
    case 'twoblock': cap(.38, .22); bx(h, .7, .14, .14, c, 0, .3, .3); backH(.24, .2); for (const sx of [-1, 1]) bx(h, .03, .2, .5, dk, sx * .315, .06, -.04); break;
    case 'bowl': cap(.36, .24); bx(h, .7, .16, .1, c, 0, .24, .32); for (const sx of [-1, 1]) bx(h, .08, .4, .66, c, sx * .34, .12, 0); backH(.5, .1); break;
    case 'curly': for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) bx(h, .22, .22, .22, (i + j) % 2 ? c : dk, -.27 + i * .18, .4 + ((i * 3 + j) % 3) * .03, -.27 + j * .18); backH(.4, .12); break;
    case 'mohawk': bx(h, .64, .06, .64, dk, 0, .32, 0); if (!hasHat) bx(h, .16, .34, .72, c, 0, .5, -.02); else bx(h, .16, .1, .72, c, 0, .36, -.02); break;
    case 'side': cap(.36, .2); bx(h, .44, .12, .14, c, -.12, .26, .3); const sp = bx(h, .3, .14, .14, c, .2, .3, .3); sp.rotation.z = -.4; backH(.42, .1); for (const sx of [-1, 1]) bx(h, .06, .3, .4, c, sx * .33, .14, -.1); break;
    case 'afro': if (!hasHat) bx(h, 1.0, .62, .9, c, 0, .4, -.06); else bx(h, 1.0, .4, .9, c, 0, .2, -.06); bx(h, .9, .5, .2, c, 0, .02, -.36); break;
    case 'long': cap(.36, .2); bx(h, .7, .14, .1, c, 0, .26, .32); bx(h, .72, 1.05, .16, c, 0, -.2, -.34); for (const sx of [-1, 1]) bx(h, .1, .9, .5, c, sx * .35, -.14, -.08); break;
    case 'bob': cap(.36, .22); bx(h, .7, .14, .1, c, 0, .24, .32); bx(h, .74, .62, .16, c, 0, .04, -.34); for (const sx of [-1, 1]) bx(h, .1, .6, .62, c, sx * .36, .04, -.02); break;
    case 'pony': { cap(.36, .2); bx(h, .68, .12, .1, c, 0, .27, .31); backH(.36, .14); const t = pv(h, 0, .28, -.4); const p1 = bx(t, .24, .3, .24, c, 0, 0, 0); const p2 = bx(t, .2, .6, .2, c, 0, -.36, -.08); p2.rotation.x = .25; bx(t, .26, .08, .26, '#ff4a8a', 0, .1, .02); break; }
    case 'twin': cap(.36, .2); bx(h, .68, .12, .1, c, 0, .27, .31); backH(.4, .1); for (const sx of [-1, 1]) { const t = pv(h, sx * .42, .2, -.1); bx(t, .22, .22, .22, c, 0, 0, 0); const tl = bx(t, .2, .7, .2, c, sx * .06, -.42, 0); tl.rotation.z = sx * .18; bx(t, .24, .07, .24, '#ff4a8a', 0, .1, 0); } break;
    case 'bun': cap(.36, .2); bx(h, .68, .12, .1, c, 0, .27, .31); backH(.4, .1); if (!hasHat) { bx(h, .32, .28, .32, c, 0, .58, -.12); bx(h, .34, .06, .34, '#ff4a8a', 0, .46, -.12); } break;
    case 'wave': cap(.36, .2); bx(h, .7, .14, .1, c, 0, .26, .32); for (let i = 0; i < 5; i++) bx(h, .74 - i * .02, .26, .18, i % 2 ? dk : c, (i % 2 ? .03 : -.03), .1 - i * .26, -.34 - (i % 2) * .03); for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) bx(h, .12, .3, .44, i % 2 ? dk : c, sx * (.36 + (i % 2) * .02), .08 - i * .3, -.08); break;
    case 'hime': cap(.37, .22); bx(h, .7, .18, .1, c, 0, .24, .32); bx(h, .74, 1.2, .16, c, 0, -.26, -.34); for (const sx of [-1, 1]) { bx(h, .1, .5, .3, c, sx * .36, .0, .14); bx(h, .1, 1.0, .36, c, sx * .36, -.2, -.14); } break;
  }
}

function buildHat(P, h, id, c) {
  const dk = shade(c, .7);
  switch (id) {
    case 'cap': bx(h, .72, .24, .72, c, 0, .44, -.02); bx(h, .6, .05, .34, dk, 0, .34, .44); bx(h, .1, .06, .1, '#ffffff', 0, .58, -.02); break;
    case 'beanie': bx(h, .72, .32, .72, c, 0, .44, -.01); bx(h, .74, .1, .74, dk, 0, .3, -.01); bx(h, .18, .16, .18, '#ffffff', 0, .66, -.01); break;
    case 'crown': { bx(h, .7, .14, .7, c, 0, .4, -.02, { e: shade(c, .35) }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = i * .5; const x = i === 0 || i === 3 ? s * .3 : s * .1; bx(h, .12, .2, .12, c, x, .55, s * (i < 2 ? .3 : -.3), { e: shade(c, .35) }); } for (const sx of [-1, 1]) bx(h, .12, .2, .12, c, sx * .3, .55, 0, { e: shade(c, .35) }); bx(h, .1, .1, .04, '#e0204a', 0, .4, .34); break; }
    case 'wizard': { bx(h, 1.0, .06, 1.0, c, 0, .36, 0); let y = .45, s = .66; for (let i = 0; i < 5; i++) { const b = bx(h, s, .22, s, i % 2 ? dk : c, (i * .04), y, -(i * .05)); y += .2; s *= .74; } bx(h, .7, .06, .7, '#ffd84a', 0, .42, 0); break; }
    case 'winter': bx(h, .72, .3, .72, c, 0, .44, -.01); bx(h, .76, .12, .76, '#ffffff', 0, .3, -.01); { const t = bx(h, .3, .3, .3, c, .16, .66, -.1); t.rotation.z = -.5; bx(h, .18, .18, .18, '#ffffff', .32, .74, -.12); } break;
    case 'bunny': bx(h, .7, .06, .1, c, 0, .36, .02); for (const sx of [-1, 1]) { const e = pv(h, sx * .18, .38, 0); const a = bx(e, .14, .5, .08, c, 0, .25, 0); bx(e, .07, .38, .09, '#ffb0c8', 0, .25, .005); e.rotation.z = sx * -.15; P.extras.push({ p: e, k: 'ear', s: sx }); } break;
    case 'phones': bx(h, .08, .1, .1, c, 0, .4, 0); { const b = bx(h, .74, .07, .1, c, 0, .37, 0); for (const sx of [-1, 1]) { bx(h, .1, .3, .3, c, sx * .36, .04, 0); bx(h, .06, .22, .22, '#222222', sx * .4, .04, 0); } } break;
    case 'flower': { const f = pv(h, .26, .32, .22); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; bx(f, .1, .1, .05, c, Math.cos(a) * .07, Math.sin(a) * .07, 0); } bx(f, .07, .07, .07, '#ffd84a', 0, 0, .02); break; }
    case 'helmet': bx(h, .76, .74, .76, c, 0, .02, -.01); bx(h, .6, .08, .04, '#111111', 0, .06, .38); bx(h, .1, .3, .04, '#111111', 0, -.12, .38); bx(h, .1, .3, .5, '#c0202a', 0, .5, -.06); break;
    case 'cowboy': bx(h, 1.06, .05, 1.0, c, 0, .34, -.02); for (const sx of [-1, 1]) { const r = bx(h, .14, .05, 1.0, c, sx * .5, .4, -.02); r.rotation.z = sx * .6; } bx(h, .66, .3, .62, c, 0, .5, -.02); bx(h, .68, .07, .64, dk, 0, .4, -.02); break;
    case 'cat': for (const sx of [-1, 1]) { const e = pv(h, sx * .2, .36, 0); const a = bx(e, .2, .2, .08, c, 0, .08, 0); a.rotation.z = Math.PI / 4; bx(e, .1, .1, .09, '#ff9ab8', 0, .07, .005).rotation.z = Math.PI / 4; P.extras.push({ p: e, k: 'ear', s: sx }); } break;
    case 'halo': { const ring = new T.Mesh(new T.TorusGeometry(.26, .035, 8, 24), mat(c, { e: c })); ring.rotation.x = Math.PI / 2; ring.position.y = .66; h.add(ring); P.extras.push({ p: ring, k: 'halo' }); break; }
    case 'horns': for (const sx of [-1, 1]) { const e = pv(h, sx * .2, .34, .05); bx(e, .1, .18, .1, c, 0, .08, 0).rotation.z = sx * -.35; bx(e, .07, .14, .07, c, sx * .06, .2, 0).rotation.z = sx * -.7; } break;
    case 'tophat': bx(h, .9, .05, .9, c, 0, .35, -.02); bx(h, .58, .5, .58, c, 0, .62, -.02); bx(h, .6, .08, .6, '#c0202a', 0, .42, -.02); break;
    case 'ribbon': { const r = pv(h, .14, .38, .02); bx(r, .26, .2, .08, c, -.14, 0, 0).rotation.z = .3; bx(r, .26, .2, .08, c, .14, 0, 0).rotation.z = -.3; bx(r, .1, .1, .1, shade(c, .8), 0, 0, 0); break; }
  }
}

function buildGlasses(h, id, c) {
  const z = .32;
  switch (id) {
    case 'round': for (const sx of [-1, 1]) { const r = new T.Mesh(new T.TorusGeometry(.085, .015, 6, 16), mat(c)); r.position.set(sx * .15, .04, z + .01); h.add(r); } bx(h, .1, .02, .02, c, 0, .05, z + .01); for (const sx of [-1, 1]) bx(h, .02, .02, .3, c, sx * .3, .05, .17); break;
    case 'sun': bx(h, .6, .12, .05, '#222222', 0, .06, .33); for (const sx of [-1, 1]) bx(h, .2, .16, .05, c, sx * .15, .04, .34); break;
    case 'heart': { bx(h, .6, .04, .04, '#222222', 0, .08, .33); for (const sx of [-1, 1]) { const g = pv(h, sx * .15, .04, .345); const a = bx(g, .1, .12, .04, c, -.03, 0, 0); a.rotation.z = .5; const b = bx(g, .1, .12, .04, c, .03, 0, 0); b.rotation.z = -.5; bx(g, .08, .08, .04, c, 0, -.05, 0).rotation.z = Math.PI / 4; } break; }
    case 'goggle': bx(h, .66, .08, .66, '#3a3a44', 0, .06, 0); for (const sx of [-1, 1]) { bx(h, .22, .2, .08, c, sx * .15, .06, .34); bx(h, .16, .14, .08, '#8ad8ff', sx * .15, .06, .36, { op: .8 }); } break;
    case 'mono': { const r = new T.Mesh(new T.TorusGeometry(.09, .018, 6, 16), mat(c, { e: shade(c, .3) })); r.position.set(.15, .04, z + .01); h.add(r); bx(h, .015, .3, .015, c, .22, -.12, z); break; }
    case 'star': bx(h, .6, .04, .04, '#222222', 0, .08, .33); for (const sx of [-1, 1]) { const g = pv(h, sx * .15, .04, .345); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; const p = bx(g, .05, .13, .04, c, Math.cos(a) * .05, -Math.sin(a) * .05, 0); p.rotation.z = -a + Math.PI / 2; } bx(g, .1, .1, .04, c, 0, 0, 0); } break;
    case 'visor': bx(h, .7, .16, .06, c, 0, .05, .34, { e: c, op: .85 }); bx(h, .04, .12, .62, '#3a3a44', .36, .05, 0); bx(h, .04, .12, .62, '#3a3a44', -.36, .05, 0); break;
    case 'pixel': bx(h, .62, .05, .04, c, 0, .09, .33); for (const sx of [-1, 1]) { bx(h, .22, .07, .04, c, sx * .15, .045, .335); bx(h, .14, .05, .04, c, sx * .17, .0, .335); bx(h, .04, .04, .045, '#ffffff', sx * .1 + (sx > 0 ? 0 : 0), .06, .34); } break;
  }
}

function buildNeck(t, id, c, tw) {
  switch (id) {
    case 'scarf': bx(t, tw * .72, .16, .58, c, 0, .98, 0); bx(t, .18, .5, .08, c, .16, .7, .29); for (let i = 0; i < 3; i++) bx(t, .19, .04, .085, '#ffffff', .16, .82 - i * .14, .29); break;
    case 'chain': for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; bx(t, .06, .06, .03, c, Math.cos(a) * .2, .98 - Math.sin(a) * .26, .26, { e: shade(c, .25) }); } bx(t, .14, .14, .04, c, 0, .66, .27, { e: shade(c, .3) }); break;
    case 'bow': bx(t, .14, .12, .06, c, -.09, .92, .27).rotation.z = .3; bx(t, .14, .12, .06, c, .09, .92, .27).rotation.z = -.3; bx(t, .07, .07, .07, shade(c, 1.4), 0, .92, .28); break;
    case 'medal': bx(t, .06, .3, .02, '#2a5ad0', -.08, .82, .26).rotation.z = -.25; bx(t, .06, .3, .02, '#c0202a', .08, .82, .26).rotation.z = .25; { const m = new T.Mesh(new T.CylinderGeometry(.11, .11, .03, 16), mat(c, { e: shade(c, .3) })); m.rotation.x = Math.PI / 2; m.position.set(0, .62, .27); t.add(m); } break;
    case 'pearl': for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; bx(t, .06, .06, .06, c, Math.cos(a) * .22, .99 - Math.sin(a) * .2, .26); } break;
    case 'bell': bx(t, tw * .7, .08, .56, c, 0, .97, 0); { const b = new T.Mesh(new T.SphereGeometry(.08, 10, 8), mat('#ffcf2a', { e: '#5a4000' })); b.position.set(0, .86, .3); t.add(b); } break;
  }
}

function buildBack(P, id, c) {
  const b = P.back, dk = shade(c, .75);
  const wing = (sx, fn) => { const w = pv(b, sx * .14, .12, -.06); fn(w, sx); P.wings.push({ p: w, s: sx }); };
  switch (id) {
    case 'angel': for (const sx of [-1, 1]) wing(sx, (w, s) => { for (let i = 0; i < 4; i++) bx(w, .3 + i * .05, .14, .06, i % 2 ? c : shade(c, .92), s * (.25 + i * .14), .3 - i * .17, 0); bx(w, .9, .16, .06, c, s * .5, .4, 0).rotation.z = s * .2; }); break;
    case 'devil': for (const sx of [-1, 1]) wing(sx, (w, s) => { bx(w, .9, .08, .05, '#2a0a10', s * .45, .36, 0).rotation.z = s * .35; for (let i = 0; i < 3; i++) { const f = bx(w, .26, .5 - i * .1, .04, c, s * (.25 + i * .22), .1 - i * .02, 0); } }); break;
    case 'cape': { const cp = pv(b, 0, .28, -.03); bx(cp, 1.0, .14, .08, shade(c, .85), 0, 0, .02); const m = bx(cp, 1.02, 1.7, .05, c, 0, -.84, -.04); bx(cp, 1.0, 1.66, .04, '#ffd84a', 0, -.84, .0); P.cape = cp; break; }
    case 'bag': bx(b, .76, .76, .32, c, 0, -.02, -.12); bx(b, .6, .28, .1, dk, 0, -.18, -.31); bx(b, .1, .06, .02, '#ffd84a', 0, -.06, -.36); for (const sx of [-1, 1]) bx(b, .08, .7, .06, dk, sx * .26, .05, .06); break;
    case 'guitar': { const gt = pv(b, 0, -.05, -.12); gt.rotation.z = .6; bx(gt, .62, .5, .14, c, 0, -.35, 0); bx(gt, .5, .32, .14, c, 0, .02, 0); bx(gt, .14, .14, .15, '#2a1a0a', 0, -.25, 0); bx(gt, .1, .9, .08, '#5a3a1a', 0, .6, 0); bx(gt, .18, .18, .1, '#2a1a0a', 0, 1.1, 0); break; }
    case 'jet': for (const sx of [-1, 1]) { const cy = new T.Mesh(new T.CylinderGeometry(.14, .14, .7, 12), mat(c)); cy.position.set(sx * .2, 0, -.16); cy.castShadow = true; b.add(cy); bx(b, .2, .14, .2, '#3a3a44', sx * .2, -.4, -.16); const fl = bx(b, .14, .34, .14, '#ffa020', sx * .2, -.65, -.16, { e: '#ff6a00', op: .85 }); P.extras.push({ p: fl, k: 'flame' }); } bx(b, .22, .4, .1, '#3a3a44', 0, 0, -.1); break;
    case 'sword': { const s = pv(b, 0, 0, -.06); s.rotation.z = .7; bx(s, .1, 1.3, .04, c, 0, .4, 0, { e: shade(c, .2) }); bx(s, .4, .08, .1, '#d8a010', 0, -.28, 0); bx(s, .08, .32, .08, '#5a2a1a', 0, -.48, 0); bx(s, .12, .1, .1, '#d8a010', 0, -.66, 0); break; }
    case 'butter': for (const sx of [-1, 1]) wing(sx, (w, s) => { bx(w, .6, .62, .03, c, s * .36, .28, 0, { op: .82 }); bx(w, .44, .44, .03, shade(c, 1.3) === '#ffffff' ? '#ffd0f0' : shade(c, 1.2), s * .3, -.24, 0, { op: .82 }); bx(w, .2, .2, .035, '#ffffff', s * .4, .32, .005, { op: .9 }); }); break;
    case 'dragon': for (const sx of [-1, 1]) wing(sx, (w, s) => { bx(w, 1.0, .1, .08, dk, s * .5, .42, 0).rotation.z = s * .3; for (let i = 0; i < 4; i++) bx(w, .24, .62 - i * .1, .04, c, s * (.2 + i * .22), .08 + i * .04, 0); bx(w, .1, .1, .1, '#ffffff', s * .98, .58, 0); }); break;
  }
}

function buildPet(P, p, id, c) {
  const dk = shade(c, .6); P.petWings = [];
  switch (id) {
    case 'bee': bx(p, .42, .38, .48, c, 0, 0, 0); bx(p, .43, .08, .49, '#222222', 0, .05, -.06); bx(p, .43, .08, .49, '#222222', 0, -.1, -.06); bx(p, .07, .07, .02, '#111', -.1, .06, .25); bx(p, .07, .07, .02, '#111', .1, .06, .25); for (const sx of [-1, 1]) { const w = pv(p, sx * .1, .2, -.05); bx(w, .34, .04, .24, '#dff4ff', sx * .17, 0, 0, { op: .7 }); P.petWings.push({ p: w, s: sx }); bx(p, .03, .16, .03, '#222', sx * .1, .26, .14); } break;
    case 'chick': bx(p, .4, .38, .4, c, 0, 0, 0); bx(p, .14, .08, .14, '#ff8a1a', 0, -.02, .25); bx(p, .06, .06, .02, '#111', -.1, .07, .21); bx(p, .06, .06, .02, '#111', .1, .07, .21); for (const sx of [-1, 1]) { const w = pv(p, sx * .2, 0, 0); bx(w, .06, .2, .24, shade(c, .9), sx * .03, 0, 0); P.petWings.push({ p: w, s: sx, flap: 'z' }); } bx(p, .1, .1, .04, c, 0, .24, .05); break;
    case 'dragon': bx(p, .4, .36, .5, c, 0, 0, 0); bx(p, .32, .3, .3, c, 0, .16, .3); bx(p, .2, .1, .14, shade(c, 1.2), 0, .08, .46); bx(p, .06, .08, .02, '#111', -.08, .22, .455); bx(p, .06, .08, .02, '#111', .08, .22, .455); for (const sx of [-1, 1]) { bx(p, .05, .12, .05, '#ffe14a', sx * .1, .36, .26); const w = pv(p, sx * .18, .14, -.05); bx(w, .34, .03, .3, dk, sx * .17, 0, 0); P.petWings.push({ p: w, s: sx }); } bx(p, .12, .12, .3, c, 0, -.06, -.35); break;
    case 'ghost': bx(p, .44, .5, .42, c, 0, 0, 0, { op: .85 }); for (let i = 0; i < 3; i++) bx(p, .12, .12, .42, c, -.15 + i * .15, -.3, 0, { op: .85 }); bx(p, .07, .1, .02, '#222', -.1, .08, .22); bx(p, .07, .1, .02, '#222', .1, .08, .22); bx(p, .08, .06, .02, '#ff7a9a', 0, -.04, .22); break;
    case 'slime': bx(p, .48, .34, .44, c, 0, -.04, 0, { op: .82 }); bx(p, .34, .14, .32, c, 0, .18, 0, { op: .82 }); bx(p, .07, .1, .02, '#123', -.1, .04, .23); bx(p, .07, .1, .02, '#123', .1, .04, .23); bx(p, .1, .06, .06, '#ffffff', -.14, .14, .2, { op: .8 }); break;
    case 'cloud': for (const [x, y, s] of [[0, 0, .36], [-.22, -.05, .28], [.22, -.05, .28], [0, .12, .3]]) bx(p, s, s * .85, s, c, x, y, 0); bx(p, .06, .06, .02, '#334', -.08, 0, .19); bx(p, .06, .06, .02, '#334', .08, 0, .19); break;
    case 'robot': bx(p, .38, .36, .36, c, 0, 0, 0); bx(p, .3, .14, .02, '#222', 0, .04, .19); bx(p, .07, .06, .02, '#3affb0', -.07, .04, .2, { e: '#3affb0' }); bx(p, .07, .06, .02, '#3affb0', .07, .04, .2, { e: '#3affb0' }); bx(p, .03, .16, .03, '#555', 0, .26, 0); bx(p, .08, .08, .08, '#ff3a3a', 0, .36, 0, { e: '#ff3a3a' }); bx(p, .2, .08, .2, '#3a3a44', 0, -.24, 0); break;
    case 'star': { const g = pv(p, 0, 0, 0); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; const s = bx(g, .12, .3, .1, c, Math.cos(a) * .12, -Math.sin(a) * .12, 0, { e: shade(c, .6) }); s.rotation.z = -a + Math.PI / 2; } bx(g, .2, .2, .12, c, 0, 0, 0, { e: shade(c, .6) }); bx(g, .04, .06, .02, '#111', -.05, .02, .07); bx(g, .04, .06, .02, '#111', .05, .02, .07); break; }
  }
}

// ---------------------------------------------------------------------
//  움직임 (t: 초)
// ---------------------------------------------------------------------
function animate(P, t, name) {
  if (!P || !P.torso) return;
  name = name || (P.data && P.data.anim) || 'idle';
  const S = Math.sin, PI = Math.PI;
  const tr = P.torso, hl = P.hipL, hr = P.hipR, sl = P.shL, sr = P.shR, hd = P.head, rig = P.rig;
  tr.position.set(0, 1, 0); tr.rotation.set(0, 0, 0); hl.rotation.set(0, 0, 0); hr.rotation.set(0, 0, 0);
  sl.rotation.set(0, 0, 0); sr.rotation.set(0, 0, 0); hd.rotation.set(0, 0, 0); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0);
  hl.position.y = hr.position.y = 1;
  let flap = 1;
  switch (name) {
    case 'walk': { const s = S(t * 6); hl.rotation.x = s * .6; hr.rotation.x = -s * .6; sl.rotation.x = -s * .5; sr.rotation.x = s * .5; rig.position.y = Math.abs(S(t * 6)) * .05; break; }
    case 'run': { const s = S(t * 11); hl.rotation.x = s * .95; hr.rotation.x = -s * .95; sl.rotation.x = -s * .9; sr.rotation.x = s * .9; tr.rotation.x = .18; rig.position.y = Math.abs(S(t * 11)) * .12; flap = 2; break; }
    case 'wave': sr.rotation.z = 2.6 + S(t * 8) * .35; sl.rotation.z = -.08; hd.rotation.z = S(t * 2) * .08; tr.position.y = 1 + S(t * 2) * .01; break;
    case 'dance': { const s = S(t * 5); tr.rotation.z = s * .12; rig.position.y = Math.abs(S(t * 5)) * .12; sl.rotation.z = -1.6 - s * .9; sr.rotation.z = 1.6 - s * .9; hl.rotation.z = -.08 - Math.max(0, s) * .3; hr.rotation.z = .08 - Math.min(0, s) * .3; hd.rotation.z = -s * .15; flap = 2; break; }
    case 'dance2': { const s = S(t * 4); rig.position.x = s * .25; rig.rotation.y = s * .2; hl.rotation.z = -.15 - Math.max(0, s) * .25; hr.rotation.z = .15 - Math.min(0, s) * .25; sl.rotation.x = -1.2; sr.rotation.x = -1.2; sl.rotation.z = .3 + Math.abs(S(t * 8)) * .25; sr.rotation.z = -.3 - Math.abs(S(t * 8)) * .25; hd.rotation.y = s * .3; break; }
    case 'jump': { const ph = (t * 1.4) % 1, h = 4 * ph * (1 - ph); rig.position.y = h * .9; const air = Math.min(1, h * 2); sl.rotation.z = -.3 - air * 2.4; sr.rotation.z = .3 + air * 2.4; hl.rotation.x = -air * .5; hr.rotation.x = -air * .5; flap = 2; break; }
    case 'clap': { const c = Math.abs(S(t * 7)); sl.rotation.x = sr.rotation.x = -1.35; sl.rotation.z = .5 * c + .1; sr.rotation.z = -.5 * c - .1; hd.rotation.x = -.05; tr.position.y = 1 + c * .015; break; }
    case 'float': rig.position.y = .55 + S(t * 1.6) * .15; hl.rotation.x = .25; hr.rotation.x = .1; hl.rotation.z = -.08; hr.rotation.z = .08; sl.rotation.z = -.45 - S(t * 1.6) * .1; sr.rotation.z = .45 + S(t * 1.6) * .1; flap = 1.6; break;
    case 'bow': { const ph = (t % 3) / 3, b = ph < .2 ? ph / .2 : ph < .5 ? 1 : ph < .7 ? 1 - (ph - .5) / .2 : 0; tr.rotation.x = b * .75; hd.rotation.x = b * .2; sl.rotation.x = sr.rotation.x = -b * .2; break; }
    case 'victory': { const p = Math.abs(S(t * 4)); sl.rotation.z = -2.7 - p * .3; sr.rotation.z = 2.7 + p * .3; rig.position.y = p * .14; hd.rotation.x = -.15; flap = 2; break; }
    case 'sit': rig.position.y = -.72; hl.rotation.x = -PI / 2 + .05; hr.rotation.x = -PI / 2 + .05; hl.rotation.z = -.06; hr.rotation.z = .06; sl.rotation.x = -.25; sr.rotation.x = -.25; tr.rotation.x = -.05; hd.rotation.y = S(t * .8) * .25; break;
    case 'spin': rig.rotation.y = t * 5; sl.rotation.z = -1.4; sr.rotation.z = 1.4; rig.position.y = Math.abs(S(t * 5)) * .06; flap = 2; break;
    case 'robot': { const st = Math.floor(t * 2.5) % 4; const ang = [0, .9, 0, -.9][st]; sl.rotation.x = st === 1 ? -1.57 : 0; sr.rotation.x = st === 3 ? -1.57 : 0; sl.rotation.z = st === 2 ? -1.57 : 0; sr.rotation.z = st === 0 ? 1.57 : 0; hd.rotation.y = ang * .5; tr.rotation.y = ang * .15; break; }
    default: // idle
      tr.position.y = 1 + S(t * 2) * .012; sl.rotation.z = -.05 - S(t * 2) * .025; sr.rotation.z = .05 + S(t * 2) * .025; hd.rotation.y = S(t * .7) * .12; hd.rotation.x = S(t * .9) * .03;
  }
  for (const w of P.wings) w.p.rotation.y = w.s * (.35 + S(t * 3 * flap) * .3);
  for (const e of P.extras) {
    if (e.k === 'ear') e.p.rotation.z = e.s * (-.15 + S(t * 3 + e.s) * .06);
    else if (e.k === 'halo') e.p.position.y = .66 + S(t * 2) * .03;
    else if (e.k === 'flame') { const f = .8 + Math.abs(S(t * 25)) * .4; e.p.scale.y = .34 * f; }
  }
  if (P.cape) P.cape.rotation.x = -.12 - Math.abs(S(t * (name === 'run' ? 6 : 1.5))) * (name === 'run' ? .5 : .08);
  if (P.pet) {
    P.pet.position.set(-1.15 + S(t * .7) * .1, 2.6 + S(t * 2) * .14 + (rig.position.y || 0) * .6, -.3);
    P.pet.rotation.y = .35 + S(t * .9) * .3;
    for (const w of P.petWings) { if (w.flap === 'z') w.p.rotation.z = w.s * (.2 + Math.abs(S(t * 10)) * .5); else w.p.rotation.z = w.s * S(t * 30) * .5; }
  }
}

// ---------------------------------------------------------------------
//  배경 그림 (프로필·꾸미기 화면용, 512×512 캔버스)
// ---------------------------------------------------------------------
function bgCanvas(id, size) {
  const W = size || 512, c = cvs(W, W), g = c.getContext('2d'), R = mulberry(id.length * 97 + id.charCodeAt(0));
  const grad = (stops) => { const l = g.createLinearGradient(0, 0, 0, W); stops.forEach((s, i) => l.addColorStop(i / (stops.length - 1), s)); g.fillStyle = l; g.fillRect(0, 0, W, W); };
  const dots = (n, col, r) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(R() * W, R() * W, (R() * .7 + .3) * r, 0, 7); g.fill(); } };
  const s = W / 512;
  switch (id) {
    case 'sky': grad(['#3a9ee8', '#8fd0ff', '#d8f0ff']); g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const x = R() * W, y = R() * W * .6; for (let j = 0; j < 4; j++) g.fillRect(x + j * 26 * s, y - (j % 2) * 14 * s, 50 * s, 26 * s); } break;
    case 'sunset': grad(['#3a1a6a', '#d0406a', '#ff9a4a', '#ffd86a']); g.fillStyle = '#fff2a0'; g.beginPath(); g.arc(W / 2, W * .72, 70 * s, 0, 7); g.fill(); g.fillStyle = '#2a1030'; for (let i = 0; i < 10; i++) g.fillRect(i * W / 10, W * (.78 + R() * .08), W / 10 + 2, W); break;
    case 'night': grad(['#05061a', '#1a1a4a', '#2a2a6a']); dots(160, '#ffffff', 1.8 * s); g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(W * .78, W * .2, 40 * s, 0, 7); g.fill(); g.fillStyle = '#1a1a4a'; g.beginPath(); g.arc(W * .74, W * .18, 36 * s, 0, 7); g.fill(); break;
    case 'galaxy': grad(['#0a0420', '#3a0a6a', '#1a0a3a']); for (let i = 0; i < 5; i++) { const rg = g.createRadialGradient(R() * W, R() * W, 0, W / 2, W / 2, W * .5); rg.addColorStop(0, ['#ff4ad8aa', '#6a4affaa', '#2ad8ffaa'][i % 3]); rg.addColorStop(1, 'transparent'); g.fillStyle = rg; g.fillRect(0, 0, W, W); } dots(200, '#ffffff', 1.6 * s); break;
    case 'sakura': grad(['#ffe0ee', '#ffc0d8', '#ffe8f0']); g.fillStyle = '#6a3a2a'; g.fillRect(W * .08, W * .2, 26 * s, W); g.fillStyle = '#ff9ac0'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(W * .1 + R() * W * .4, R() * W * .4, 40 * s, 0, 7); g.fill(); } dots(70, '#ff7ab0', 5 * s); break;
    case 'ocean': grad(['#2ac8ff', '#0a6ac8', '#04205a']); g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(R() * W, R() * W, R() * 8 * s + 2, 0, 7); g.fill(); } g.fillStyle = '#e8c88a'; g.fillRect(0, W * .88, W, W); for (let i = 0; i < 6; i++) { g.fillStyle = ['#ff5a5a', '#ffa020', '#6aff9a'][i % 3]; g.fillRect(R() * W, W * (.7 + R() * .14), 30 * s, 18 * s); } break;
    case 'neon': grad(['#0a0420', '#2a0a4a', '#4a0a5a']); for (let i = 0; i < 12; i++) { const x = i * W / 12, h = (R() * .5 + .3) * W; g.fillStyle = '#120828'; g.fillRect(x, W - h, W / 12 - 3, h); g.fillStyle = ['#ff2ad8', '#2ad8ff', '#ffd84a'][i % 3]; for (let j = 0; j < 8; j++) if (R() > .4) g.fillRect(x + 6 * s, W - h + 14 * s + j * 28 * s, 8 * s, 10 * s); } g.strokeStyle = '#ff2ad8'; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(0, W * .94); g.lineTo(W, W * .94); g.stroke(); break;
    case 'snow': grad(['#8ab0d8', '#c8dcf0', '#ffffff']); dots(220, '#ffffff', 4 * s); g.fillStyle = '#2a6a4a'; for (let i = 0; i < 6; i++) { const x = i * W / 5; g.beginPath(); g.moveTo(x, W * .55); g.lineTo(x - 40 * s, W * .85); g.lineTo(x + 40 * s, W * .85); g.fill(); } g.fillStyle = '#ffffff'; g.fillRect(0, W * .85, W, W); break;
    case 'desert': grad(['#ffb86a', '#ffd89a', '#ffe8b8']); g.fillStyle = '#e8a050'; g.beginPath(); g.moveTo(0, W * .75); for (let x = 0; x <= W; x += 16) g.lineTo(x, W * .72 + S0(x / W * 6) * 30 * s); g.lineTo(W, W); g.lineTo(0, W); g.fill(); g.fillStyle = '#3a8a3a'; g.fillRect(W * .7, W * .5, 22 * s, 120 * s); g.fillRect(W * .7 - 26 * s, W * .56, 26 * s, 14 * s); g.fillRect(W * .7 - 26 * s, W * .5, 12 * s, 26 * s); break;
    case 'forest': grad(['#8ad0ff', '#c8f0c8', '#4a9a4a']); for (let i = 0; i < 14; i++) { const x = R() * W, h = (R() * .3 + .3) * W; g.fillStyle = '#5a3a1a'; g.fillRect(x - 6 * s, W - h * .5, 12 * s, h * .5); g.fillStyle = ['#2a8a3a', '#3aa84a', '#1a6a2a'][i % 3]; g.fillRect(x - 40 * s, W - h, 80 * s, h * .6); } g.fillStyle = '#3a8a2a'; g.fillRect(0, W * .9, W, W); break;
    case 'rainbow': grad(['#bfe8ff', '#ffffff']); { const cols = ['#ff3a3a', '#ff9a2a', '#ffe02a', '#3ad04a', '#2a8aff', '#8a3aff']; g.lineWidth = 28 * s; cols.forEach((cc, i) => { g.strokeStyle = cc; g.beginPath(); g.arc(W / 2, W * .9, W * .45 - i * 28 * s, Math.PI, 0); g.stroke(); }); } break;
    case 'lava': grad(['#1a0404', '#5a0a0a', '#ff4a0a']); g.fillStyle = '#ff8a1a'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(R() * W, W * (.75 + R() * .25), (R() * 30 + 10) * s, 0, 7); g.fill(); } dots(60, '#ffd04a', 3 * s); break;
    case 'candy': grad(['#ffd0f0', '#d0e8ff']); for (let i = 0; i < 16; i++) { const x = R() * W, y = R() * W, r = (R() * 20 + 14) * s; g.fillStyle = ['#ff5aa8', '#5ad8ff', '#ffe04a', '#8aff8a'][i % 4]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 4 * s; g.beginPath(); g.arc(x, y, r * .6, 0, 4); g.stroke(); } break;
    case 'game': grad(['#0a1a3a', '#12306a', '#2a4aa0']); g.globalAlpha = .12; g.fillStyle = '#ffffff'; for (let y = 0; y < W; y += 32 * s) for (let x = (y / (32 * s)) % 2 * 32 * s; x < W; x += 64 * s) g.fillRect(x, y, 32 * s, 32 * s); g.globalAlpha = 1; g.font = 'bold ' + Math.round(90 * s) + 'px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffd84a'; g.fillText('AI게임장', W / 2, W * .3); break;
    default: grad(['#d8dce4', '#eef0f4', '#c8ccd4']); g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 9; i++) { const w = (R() * 60 + 40) * s, h = (R() * .5 + .25) * W; g.fillRect(R() * W, W - h, w, h); } // studio
  }
  return c;
}
function S0(x) { return Math.sin(x); }
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------------
//  서버에서 불러오기 (AI게임장 서버 /api/chat)
// ---------------------------------------------------------------------
function lobbyToken() {
  let t = null;
  try { const h = new URLSearchParams(location.hash.slice(1)); t = h.get('token'); } catch (e) {}
  if (!t) for (const k of ['aigameroom_jwt_token', 'hero_clicker_jwt_token', 'abuse_jwt_token', 'sky2026_jwt_token']) { try { const v = localStorage.getItem(k); if (v) { t = v; break; } } catch (e) {} }
  return t;
}
function req(path, opt) {
  opt = opt || {};
  return new Promise((res) => {
    const ctl = root.AbortController ? new AbortController() : null;
    const tm = setTimeout(() => { if (ctl) ctl.abort(); res({ ok: false, status: 0, error: 'timeout' }); }, opt.ms || 8000);
    fetch(API + path, { method: opt.body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, opt.headers || {}), body: opt.body ? JSON.stringify(opt.body) : undefined, signal: ctl ? ctl.signal : undefined })
      .then(r => r.json().catch(() => ({})).then(j => { clearTimeout(tm); j.status = r.status; if (j.ok == null) j.ok = r.ok; res(j); }))
      .catch(() => { clearTimeout(tm); res({ ok: false, status: 0, error: 'network' }); });
  });
}
function cached() { try { const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); return c && c.a ? c : null; } catch (e) { return null; } }
function setCache(o) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(o)); } catch (e) {} }
// AI게임장 로그인 토큰으로 내 캐릭터 정보 (이름·공개번호·캐릭터). 실패하면 이 기기에 남은 마지막 캐릭터.
async function login(token) {
  token = token || lobbyToken();
  if (!token) return { ok: false, code: 'NEED_LOGIN' };
  const r = await req('/api/chat/login', { body: { token }, ms: 9000 });
  if (r.ok && r.vip === false) { try { localStorage.removeItem(CACHE_KEY); } catch (e) {} } // v8: VIP가 아니면 남/여 기본 캐릭터만
  else if (r.ok && r.avatar) setCache({ name: r.name, pid: r.pid, a: r.avatar, t: Date.now() });
  return r;
}
async function loadMine() {
  const r = await login();
  if (r.ok) return r.avatar ? normalize(r.avatar) : null;
  if (r.code === 'NEED_LOGIN' || r.code === 'NEED_NICK' || r.code === 'DUPLICATE_LOGIN') return null;
  const c = cached(); return c ? normalize(c.a) : null;
}
async function loadById(pid) { const r = await req('/api/chat/avatar/' + encodeURIComponent(pid)); return r.ok && r.avatar ? Object.assign(r, { avatar: normalize(r.avatar) }) : null; }
async function loadByName(name) { const r = await req('/api/chat/avatar?name=' + encodeURIComponent(name)); return r.ok && r.avatar ? Object.assign(r, { avatar: normalize(r.avatar) }) : null; }
async function loadMany(list) { // list: [{pid}|{name}] 최대 50명 → { pid 또는 name: {name,pid,avatar} }
  const r = await req('/api/chat/avatars', { body: { pids: list.filter(x => x.pid).map(x => x.pid), names: list.filter(x => x.name && !x.pid).map(x => x.name) } });
  const out = {}; if (r.ok && Array.isArray(r.list)) for (const it of r.list) { it.avatar = normalize(it.avatar); out[it.pid] = it; out['name:' + it.name] = it; }
  return out;
}

root.AIGAvatar = {
  VERSION, API, CAT, SLOTS, COLOR_SLOTS, SKINS, PALETTE, EYE_COLORS, DEFAULTS, PRESETS,
  normalize, fromPreset, itemOf, colorOf, build, animate, bgCanvas, drawFace,
  lobbyToken, login, loadMine, loadById, loadByName, loadMany, cached, setCache, req,
  dispose(P) { if (P && P.g) { P.g.traverse(o => { if (o.geometry && o.geometry !== BOX) o.geometry.dispose(); }); if (P.g.parent) P.g.parent.remove(P.g); } }
};
})(typeof window !== 'undefined' ? window : globalThis);
