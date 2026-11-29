// 체험형 튜토리얼 단계 (데이터만, 판정은 TutorialService)
// v5.5 목표 목록 폐지 → 납품 프로젝트가 목표 (services/goalService.js)

// 체험형 튜토리얼 단계 (데이터만 정의, 진행 판정은 TutorialService).
// 칸 좌표는 시작 영토 안의 로컬 [i, j] — MapGenerator의 시작 영토 배치와 맞춰 둔다.
export const TUTORIAL = {
  // 마을에서 나가 광산 옆·제련소 자리를 지나 다시 마을로 돌아오는 순환선 (왕복선은 열차 1대뿐이라)
  path: [[1, 2], [2, 2], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [6, 2], [6, 3], [5, 3], [4, 3], [3, 3], [2, 3], [1, 3]],
  mine: [4, 0],
  smelter: [5, 1],
  bonus: 50,
  steps: [
    { id: 'welcome', title: '어서 오세요, 철도 감독님!', text: '마을에서 출발하는 철도를 놓아 돈을 벌어 봐요. 하나씩 직접 해 보면서 배워요.', button: '시작하기' },
    { id: 'pan', title: '지도 둘러보기', text: '지도의 빈 곳을 마우스로 누른 채 끌어서 움직여 보세요. 휠로 확대·축소도 돼요.', tools: ['select'] },
    { id: 'pickTrack', title: '선로 도구 고르기', text: '아래 가운데의 [선로] 버튼을 눌러 주세요. 키보드 2도 돼요.', ui: 'tool:track', tools: ['track'] },
    { id: 'drawTrack', title: '선로 깔기', text: '마을에서 시작해 반짝이는 안내선을 따라 끌어 주세요. 중간에 손을 떼도 이어서 그릴 수 있어요. 한 바퀴 돌아 마을로 돌아오면 순환선 완성!', map: 'path', tools: ['track'] },
    { id: 'placeMine', title: '광산 짓기', text: '반짝이는 광석 칸을 클릭하고 [광산 짓기]를 누르세요. 바로 옆을 지나는 선로의 열차가 광석을 실어 가요.', map: 'mine', uis: ['build:mine'], tools: ['select'], builds: ['mine'] },
    { id: 'pickTrain', title: '열차 넣기', text: '반짝이는 선로를 클릭하고 [열차] → [새 열차]를 누르세요. 화물칸 1칸 값만 내면 기관차는 자동으로 붙어요.', map: 'route', uis: ['menu:train', 'train:new'], tools: ['select'] },
    { id: 'watch', title: '첫 운행!', text: '열차가 광석을 싣고 마을로 돌아와 팔 때까지 지켜보세요. 마을에 도착하면 골드가 들어와요.', tools: ['select'] },
    { id: 'placeSmelter', title: '더 비싸게 팔기: 제련소', text: '광석을 철로 바꾸면 4배 값이에요! 반짝이는 선로 칸을 클릭하고 [건설] → [제련소]를 고르세요. 선로가 건물을 관통해요.', map: 'smelter', uis: ['menu:build', 'build:smelter'], tools: ['select'], builds: ['smelter'] },
    { id: 'addWagon', title: '화물칸 늘리기', text: '광석과 철을 함께 실으려면 칸이 더 필요해요. 선로를 클릭하고 [열차] → 열차 1의 [+]를 누르세요. 화물칸은 열차마다 20칸까지 붙어요.', map: 'route', uis: ['menu:train', 'wagon:add'], tools: ['select'] },
    { id: 'useSpeed', title: '빠르게 감기', text: '왼쪽 아래 [3×] 버튼을 눌러 보세요. 시간이 세 배 빨리 흘러요. Space는 일시정지예요.', ui: 'speed:3', tools: ['select'] },
    { id: 'done', title: '완벽해요!', text: '열차가 광석을 제련소에, 철을 마을로 날라요. 보너스 50G! 이제 오른쪽 위 납품 프로젝트를 채워 보세요 — 아래 힌트 줄이 다음 할 일을 알려 줘요. 완성하면 연구 포인트와 개척권이 생겨요. Tab: 노선·프로젝트·점검', button: '자유롭게 플레이' },
  ],
};

