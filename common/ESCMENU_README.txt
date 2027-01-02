AI게임장 공용 ESC 메뉴 (escmenu.js, 메뉴 v1)
==========================================
모든 게임이 같은 ESC 메뉴를 쓰게 만든 파일이에요. 금색 빛 테두리, 글자는 한 줄(길면 … 로 줄여요), 좌우 여백 넉넉하게.
위치: aigameroom/common/escmenu.js  → 게임 폴더에서 <script src="../common/escmenu.js"></script>

메뉴 구성 (승인한 15개 + 아래 버튼 3개)
 탭: 👥 회원 · ⚙️ 설정 · ❔ 도움말
 1 회원: 이 방 사람 얼굴 + 별명 + 친구 추가
 2 전체 볼륨  3 배경음악 볼륨  4 효과음 볼륨  5 키보드 소리 종류(게임이 목록을 넘겨 줘요, VIP 잠금 가능)
 6 게임 채팅 · 머리 위 말풍선  7 그래픽 품질(낮음·보통·높음)  8 최대 프레임(30·60·제한 없음)
 9 그림자 · 달리기 이펙트  10 전체 화면  11 카메라 민감도 · 카메라 반전
 12 조이스틱 크기 · 위치 · 진동  13 사람 이름 표시 · 다른 유저 숨기기  14 FPS 표시  15 맨 아래 버전
 아래 버튼: [L] 나가기 · [R] 리스폰 · [ESC] 계속하기

다른 게임에 붙이는 법
 AIGEscMenu.init({
   game: '게임 이름', version: 'v3',                 // 맨 아래 버전 표시 (업데이트마다 올리기)
   members: () => [{ name:'별명', face:'이미지주소', vip:true, me:true, sub:'레벨 5' }],
   onFriend: m => { ... },                            // 친구 추가 버튼
   onExit: () => { location.href = 'https://02826k.github.io/aigameroom/'; },
   onRespawn: () => { ... },
   onChange: (key, value) => { ... },                 // 설정이 바뀌면 (시작할 때 한 번씩 전부 불러 줘요)
   soundTypes: [{ id:'a', n:'소리 이름', vip:false }], isVip: () => false,
   hide: ['keySound', 'trail'],                       // 그 게임에 없는 줄 숨기기
   help: [['이동','WASD'], ['점프','스페이스']],
   canOpen: () => true                                // ESC로 열어도 되는 때
 });
 AIGEscMenu.get('volMaster')  // 0~10    AIGEscMenu.open() / close() / isOpen() / refresh()

설정 이름: volMaster volBgm volSfx keySound gameChat bubbles quality maxFps shadows trail camSens camInvert joySize joySide vibrate names hideOthers showFps
설정은 모든 게임이 같이 써요 (볼륨을 한 번 맞추면 다른 게임도 같은 값). 키보드 소리처럼 게임마다 다른 것만 게임 이름별로 따로 저장해요.
