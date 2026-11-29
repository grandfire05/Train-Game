// 게임 주스 (v6.9 main.js에서 분리): 게임 이벤트 → 화면 연출 + 소리 + 배너.
// 게임 규칙은 모르고, 일어난 일을 "보여 주는" 것만 맡는다 (단일 책임).
import { RULES, CARGO, THEMES, BUILDINGS, BUILD_MENU, TRAIN_LOOK, dateText } from '../core/config.js';
import { projectRewards } from '../core/projects.js';
import { formatGold } from '../core/util.js';
import { iso } from '../render/camera.js';
import { icon } from './dom.js';

export function wireFeedback({ events, game, camera, effects, sound, celebrate, notify, infoBar, refreshUi, isQuiet, goalBanner = null }) {
  const juice = (name, fn) => events.on(name, p => { if (!isQuiet()) fn(p); });
  const center = b => b.center;
  const screenCenterWorld = () => camera.toWorld(camera.width / 2, camera.height * 0.35);
  let lastGold = game.wallet.gold, lastDeliverSfx = 0;

  juice('income', ({ amount, building }) => {
    const [i, j] = center(building);
    effects.coins(i, j, Math.min(10, 3 + Math.round(amount / 6)));
    effects.text(`+${formatGold(amount)}G`, i + 0.4, j - 0.4);
    sound.play('coin');
  });
  juice('gold:changed', g => { if (g !== lastGold) infoBar.bump(g > lastGold ? 'up' : 'down'); lastGold = g; });
  juice('building:built', b => { effects.spawn(b); const [i, j] = center(b); effects.dust(i, j, 14); effects.ring(i, j, '#EADFC6'); sound.play('build'); });
  juice('building:removed', b => { const [i, j] = center(b); effects.dust(i, j, 16); sound.play('remove'); });
  juice('building:upgraded', b => { effects.spawn(b); const [i, j] = center(b); effects.ring(i, j); effects.sparkle(i, j); sound.play('levelup'); });
  juice('track:laid', ({ path }) => { effects.flash(path); path.forEach(t => effects.sparkle(t.i + 0.5, t.j + 0.5)); sound.play('track'); });
  juice('track:removed', ({ tiles }) => { tiles.slice(0, 12).forEach(t => effects.dust(t.i + 0.5, t.j + 0.5, 5)); sound.play('remove'); });
  juice('train:added', ({ route, fresh }) => { const [i, j] = route.hub.center; effects.ring(i, j, TRAIN_LOOK.trim); sound.play(fresh ? 'train' : 'build'); });
  juice('territory:unlocked', T => {
    const w = game.world, S = w.territorySize, ci = T.ti * S + S / 2, cj = T.tj * S + S / 2;
    const newTheme = w.territories.filter(x => x.owned && x.type === T.type && w.continentOf(x) === w.continentOf(T)).length === 1;
    effects.ring(ci, cj); const [x, y] = iso(ci, cj); effects.confetti(x, y, newTheme ? 60 : 30); effects.burst(ci, cj, 20, '#EADFC6'); effects.shake(newTheme ? 6 : 3); sound.play('fanfare');
    celebrate.show({ kind: 'unlock', icon: icon(newTheme ? 'compass' : 'map'), title: newTheme ? `새 지역 「${T.name}」` : '영토 해금!', chips: [`화물칸 한도 +${newTheme ? RULES.wagonPerTerritory + RULES.wagonPerTheme : RULES.wagonPerTerritory}칸`, '새 땅'] });
    const unlocked = newTheme ? BUILD_MENU.filter(k => BUILDINGS[k].theme === T.type).map(k => BUILDINGS[k].name) : [];
    if (unlocked.length) notify(`새 건물: ${unlocked.join(', ')} — 자원·선로 칸을 누르면 지을 수 있어요`, 'good');
  });
  juice('block:explored', ({ bi, bj, theme }) => {
    const B = game.world.territorySize * 3, [x, y] = iso(bi * B + B / 2, bj * B + B / 2);
    effects.confetti(x, y, 50); sound.play('fanfare');
    notify(`${game.expansion.direction(bi, bj)}에 「${THEMES[theme].name}」 구역이 생겼어요! 맞닿은 땅부터 개척권으로 열어요`, 'good');
    notify(`연구 트리에 「${THEMES[theme].name}」 관련 칸이 새로 보여요 (K)`, 'info');
  });
  // 납품: 마을 위로 화물 이름이 떠오르고 진행 막대가 반짝
  juice('project:delivered', ({ city, cargo, count }) => {
    const [i, j] = city.center;
    effects.text(`${CARGO[cargo].name} +${count}`, i - 0.6, j + 0.6, { color: CARGO[cargo].color, size: 14 });
    effects.pulse(city);
    if (performance.now() - lastDeliverSfx > 250) { lastDeliverSfx = performance.now(); sound.play('pick'); }
  });
  // 납품 프로젝트 완성 = 마을 레벨업: 빛줄기 + 색종이 + 살짝 흔들림 + 배너
  juice('city:levelup', ({ city: c, project }) => {
    const [i, j] = c.center;
    effects.burst(i, j, 60); effects.ring(i, j); const [x, y] = iso(i, j, 60); effects.confetti(x, y, 60); effects.shake(7);
    sound.play('fanfare'); setTimeout(() => sound.play('levelup'), 350);
    celebrate.show({ kind: 'levelup', icon: icon('flag'), title: `${c.name} Lv ${c.cityLevel + 1}`, sub: `「${project.name}」 완성!`, chips: projectRewards(c.theme, project.n) });
    refreshUi();
  });
  // 시대 넘김: 새 대륙으로 카메라 + 큰 배너
  juice('era:changed', ({ era, day, center: [ci, cj] }) => {
    camera.centerOn(ci, cj);
    const [x, y] = iso(ci, cj); effects.confetti(x, y, 90); effects.shake(8); sound.play('fanfare');
    celebrate.show({ kind: 'unlock', icon: icon('flag'), title: era.name, sub: `${dateText(day)} · 바다 건너 「${era.continent}」이 열렸어요`, chips: ['새 대륙', '영토 1칸', '마을 1곳'] });
    refreshUi();
  });
  events.on('tutorial:finished', ({ bonus }) => {
    const [x, y] = screenCenterWorld(); effects.confetti(x, y, 70); sound.play('fanfare');
    if (bonus) notify(`튜토리얼 완료! 보너스 +${bonus}G`, 'good');
    if (goalBanner) goalBanner.render();
  });
  return { syncGold() { lastGold = game.wallet.gold; infoBar.shown = lastGold; } };
}
