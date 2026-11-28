# 순환선 — 1927 철도 경영

HTML · CSS · JavaScript만으로 된 정적 웹 게임입니다. 빌드 과정 없이 이 폴더 그대로 GitHub Pages에 올리면 됩니다.

```
index.html      화면 골격
css/style.css   스타일
js/main.js      시작점 (모든 객체를 만들고 연결)
js/…            core · world · model · network · systems · services · planning
                persistence · app · render · input · ui
```

## GitHub Pages
1. 이 폴더 내용을 저장소 맨 위에 올립니다 (`index.html`이 저장소 루트에 오도록).
2. Settings → Pages → Source: **Deploy from a branch**, Branch: **main / (root)** → Save.
3. `https://<아이디>.github.io/<저장소>/` 에서 실행됩니다.

## 내 컴퓨터에서 실행
JS 모듈(`type="module"`)을 쓰기 때문에 `index.html`을 더블클릭하면 브라우저가 막습니다. 간단한 로컬 서버로 여세요.
```bash
python3 -m http.server 8000     # 이 폴더에서 실행 후 http://localhost:8000 접속
```
VS Code라면 Live Server 확장으로 열어도 됩니다.
