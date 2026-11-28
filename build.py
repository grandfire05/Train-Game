"""모듈 소스(src/)를 브라우저에서 바로 열리는 단일 index.html로 묶는다.

ES 모듈은 file:// 로 열면 막히므로, import/export를 걷어내고 의존 순서대로 이어 붙인 뒤
하나의 즉시 실행 함수로 감싼다. 모듈 최상위 이름은 프로젝트 전체에서 겹치지 않게 유지한다.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'
ORDER = [
    'core/config.js', 'core/util.js', 'core/events.js',
    'world/world.js', 'model/buildings.js', 'world/mapGenerator.js',
    'model/train.js', 'model/geometry.js', 'model/route.js',
    'network/trackNetwork.js', 'network/routeBuilder.js',
    'systems/registry.js', 'systems/routeSystem.js', 'systems/income.js', 'systems/simulation.js',
    'services/wallet.js', 'services/buildService.js', 'services/trackService.js', 'services/routeService.js', 'services/trainService.js',
    'services/territoryService.js', 'services/goalService.js', 'services/undoService.js', 'services/tutorialService.js',
    'planning/trackPlanner.js', 'persistence/storage.js', 'persistence/gameSerializer.js',
    'app/commands.js', 'app/viewState.js',
    'render/camera.js', 'render/pen.js', 'render/buildingArt.js', 'render/trackArt.js', 'render/trainArt.js',
    'render/terrainArt.js', 'render/effects.js', 'render/thumbnails.js', 'render/renderer.js',
    'input/tools.js', 'input/inputController.js',
    'ui/dom.js', 'ui/toasts.js', 'ui/sound.js', 'ui/inspector.js', 'ui/panels.js', 'ui/sidebar.js', 'ui/tutorialOverlay.js',
    'main.js',
]

def strip(code: str) -> str:
    code = re.sub(r'^import .*?;\s*$', '', code, flags=re.M)
    return re.sub(r'^export (?=(const|let|class|function|async))', '', code, flags=re.M)

def main():
    missing = [p for p in SRC.rglob('*.js') if str(p.relative_to(SRC)) not in ORDER]
    if missing:
        sys.exit(f'build order에 없는 파일: {missing}')
    parts = [f'// ---- {name} ----\n' + strip((SRC / name).read_text(encoding='utf-8')) for name in ORDER]
    bundle = "(() => {\n'use strict';\n" + '\n'.join(parts) + '\n})();'
    html = (SRC / 'template.html').read_text(encoding='utf-8').replace('/*BUNDLE*/', bundle)
    (ROOT / 'dist').mkdir(exist_ok=True)
    (ROOT / 'dist' / 'index.html').write_text(html, encoding='utf-8')
    (ROOT / 'dist' / '.nojekyll').write_text('', encoding='utf-8')
    print('built dist/index.html', len(html), 'bytes')

if __name__ == '__main__':
    main()
