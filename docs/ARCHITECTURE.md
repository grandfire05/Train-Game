# 코드 구조

## 폴더 구조

```
src/
  core/         config(게임 데이터) · util(순수 함수) · events(이벤트 버스)
  world/        Tile · Territory · World(지형 모델) · MapGenerator(시드 기반 생성)
  model/        Building 계층(Producer/Processor/City) · Train · Route · 선로 기하
  network/      TrackNetwork(칸 연결 추가·삭제·경로 탐색) · RouteBuilder(선로 묶음 → 노선, 운행 경로 계산)
  systems/      Simulation(시간 진행) · RouteSystem(열차 이동) · IncomeTracker · BuildingRegistry
  services/     Wallet · Build/Track/Route/Train/Territory/Goal/Undo 서비스 (규칙과 상태 변경)
  planning/     TrackPlanner (선로 그리기 초안: 잇기·갈림길·교차로·고리)
  persistence/  저장소 인터페이스(LocalStorage/Memory) · GameSerializer
  app/          Commands(사용자 의도 단위 동작 + 되돌리기 + 알림) · ViewState(선택·호버·도구)
  render/       Camera · Pen(그리기 도구) · Terrain/Track/Building/Train Art · Renderer
  input/        Tool(상태 패턴: 선택·선로·건설·열차·철거) · InputController
  ui/           Sidebar(현황·속도·도구·상황별 패널) · Inspector · RouteList · GoalBanner · CursorTip · HelpModal · Toasts
  main.js       컴포지션 루트 (모든 객체 생성·연결)
  template.html 화면 골격 + 스타일
build.py        src → dist/index.html 단일 파일 번들
```

## SOLID 적용

| 원칙 | 적용 |
|---|---|
| 단일 책임 (SRP) | 모델은 상태만, 서비스는 규칙·변경, 렌더러는 그리기 순서만, Art 클래스는 각 레이어 그림만, UI는 표시만 담당 |
| 개방-폐쇄 (OCP) | 화물·건물·마을·지형·목표는 `config.js` 데이터 추가로 확장. 건물 배치 규칙(`PLACEMENT_RULES`), 건물 그림(`DESIGNS`), 인스펙터 뷰(`VIEWS`), 건물 클래스(`BUILDING_CLASSES`)는 맵에 항목만 추가 |
| 리스코프 치환 (LSP) | `Producer/Processor/City`는 모두 `Building`의 `update/visit/serialize`를 같은 의미로 구현 → RouteSystem·Simulation은 종류를 모른 채 호출. 도구 5종도 같은 `Tool` 인터페이스 |
| 인터페이스 분리 (ISP) | UI·입력은 `Commands`(사용자 동작)와 `ViewState`만 사용하고 도메인 서비스 세부를 모름 |
| 의존성 역전 (DIP) | 저장은 `load/save/clear` 인터페이스(`LocalStorageRepository`, `MemoryRepository`)에 의존. 모든 협력 객체는 생성자로 주입되고 `main.js`에서만 조립. 도메인→UI 알림은 `EventBus` 이벤트로 |

## 주요 흐름

- **프레임**: `Simulation.frame` → 건물 `update` + `RouteSystem.update`(열차 이동, 칸 중심 통과 시 `building.visit`) → `Renderer.draw` → UI 갱신
- **오프라인**: 저장 시각과의 차이를 `Simulation.fastForward`로 정산 (최대 4시간). 백그라운드 탭 복귀도 같은 경로
- **선로망 → 노선**: 선로는 칸마다 연결 방향(비트마스크)으로 저장. 바뀔 때마다 `RouteSystem.recompute`가 마을에 닿은 선로 묶음마다 노선을 만들고(`RouteBuilder`), 겹치는 칸이 가장 많은 옛 노선의 열차·설정을 넘겨받는다
- **운행 경로**: 안 지난 선로를 우선 따라가고(갈림길에서 방향 설정에 따라 오른쪽/왼쪽 우선), 갈 곳이 없으면 안 지난 선로가 남은 가장 가까운 곳 또는 마을로 최단 이동 → 모든 선로를 지나고 막다른 길에서만 되돌아온다
- **교차로**: 십자 칸은 가로·세로가 별개 노드라 노선을 잇지 않는다. 다른 열차가 점유 중이면 진입 직전에서 대기
- **되돌리기**: 각 `Commands` 동작이 되돌리는 함수를 `UndoService`에 등록 (노선 철거 후에는 기록 초기화)

## v0.4 추가 모듈 (튜토리얼 · 보조 탭 · 게임 주스)
- `services/tutorialService.js` — 체험형 튜토리얼 진행/판정. 단계마다 허용 도구·건물·칸만 열어 둠(가벼운 강제). 저장에 진행 상태 포함.
- `ui/tutorialOverlay.js` — 안내 카드, 눌러야 할 버튼 반짝임 + "여기!" 화살표. 지도 칸 강조는 Renderer가 그림.
- `ui/sidebar.js` — `Sidebar`(큰 카테고리) + `Flyout`(왼쪽 빈 공간에 열리는 보조 탭: 건설 목록/선택 정보/노선 목록).
- `render/effects.js` — 동전·먼지·반짝임·연기·고리·색종이, 떠오르는 +G, 건물 튀어나오는 등장, 선로 반짝임.
- `render/thumbnails.js` — 건설 카드용 건물 미리보기(지도와 같은 그림으로 생성).
- `ui/sound.js` — WebAudio 합성 효과음, 음소거 저장.
- 프레임 루프는 다음 프레임을 먼저 예약하고 오류를 잡아 게임이 멈추지 않음(선로 깐 뒤 멈춤 버그의 원인: 마을과 안 이어진 노선을 선택해 정보창이 오류).
