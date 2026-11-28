# 순환선 — 1927 철도 경영

선로를 그려 마을과 자원을 잇고, 열차로 화물을 날라 돈을 버는 쿼터뷰 방치형 철도 퍼즐 게임입니다. PC 브라우저용이에요.

- 바로 플레이: `https://<깃허브 아이디>.github.io/<저장소 이름>/` (GitHub Pages 설정 후)
- 외부 라이브러리 없이 HTML5 Canvas + 순수 JavaScript로 만들었습니다.
- 진행 상황은 브라우저 localStorage에 자동 저장됩니다.

## 로컬에서 실행

```bash
python3 build.py          # src/ → dist/index.html
open dist/index.html      # 또는 파일을 브라우저로 끌어다 놓기
```

빌드에는 Python 3 표준 라이브러리만 필요합니다. 결과물은 파일 하나(`dist/index.html`)라 서버 없이 열립니다.

## GitHub Pages로 호스팅

1. 이 폴더를 새 GitHub 저장소에 올립니다.
   ```bash
   git init
   git add .
   git commit -m "순환선 첫 커밋"
   git branch -M main
   git remote add origin https://github.com/<아이디>/<저장소>.git
   git push -u origin main
   ```
2. 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿉니다.
3. 끝. `main`에 푸시할 때마다 `.github/workflows/deploy.yml`이 `build.py`를 돌려 `dist/`를 배포합니다. 진행 상황은 저장소의 **Actions** 탭에서 볼 수 있어요.

`dist/`는 빌드 결과라 저장소에 올리지 않습니다(`.gitignore`).

## 폴더

```
.github/workflows/deploy.yml  푸시 → 빌드 → GitHub Pages 배포
src/                          게임 소스 (ES 모듈) + template.html(화면 골격·스타일)
build.py                      src/를 하나의 index.html로 묶는 빌드 스크립트
docs/ARCHITECTURE.md          코드 구조·SOLID 적용·주요 흐름
```

## 조작

| 키 | 동작 |
|---|---|
| 1~5 | 선택 · 선로 · 건설 · 열차 · 철거 |
| R | 노선 목록 |
| Ctrl+Z | 되돌리기 |
| Space | 일시정지 |
| 휠 / + − | 확대·축소 |
| 드래그 / WASD | 지도 이동 |
| H | 도움말 |

## 새 파일 추가할 때

`build.py`의 `ORDER` 목록에 의존 순서대로 넣어야 합니다(빠지면 빌드가 멈추며 알려 줍니다). 모든 파일이 하나로 합쳐지므로 파일 최상위 이름(클래스·함수·상수)은 프로젝트 전체에서 겹치면 안 됩니다.
