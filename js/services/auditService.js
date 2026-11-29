import { iga, eul } from '../core/josa.js';
// 공장 점검 (v5.0 실시간). 건물마다 최근 약 90초 동안 쉰 시간으로 "어디가 막혔는지"를 알려 준다.
//  · 가공·제작: 재료가 모자라 쉼(starved) / 완성품이 쌓여 멈춤(full)
//  · 생산: 창고가 가득 차 멈춤 (열차가 다 못 실어 감, 또는 선로 미연결)
//  · 저장소: 가득 참
// 고칠지 말지는 플레이어가 정한다 — 점검표는 알려 주기만 한다.
import { CARGO } from '../core/config.js';

const AUDIT = { minSec: 20, minRatio: 0.25, maxIssues: 6 };
// 받침에 따라 이/가

export class AuditService {
  constructor({ events, registry }) {
    Object.assign(this, { events, registry });
    this.flags = new Map(); this.issues = [];
  }

  // 건물 하나의 문제 (없으면 null)
  issueOf(b) {
    const a = b.audit;
    if (!a || a.t < AUDIT.minSec) return null;
    const pct = r => Math.round(r * 100);
    if (b.kind === 'processor') {
      const rs = a.starved / a.t, rf = a.full / a.t;
      if (rs >= AUDIT.minRatio && rs >= rf) {
        const k = Object.keys(a.lack).sort((x, y) => a.lack[y] - a.lack[x])[0] || Object.keys(b.inputs)[0];
        const n = CARGO[k].name;
        return { b, kind: 'starved', ratio: rs, tag: '재료 부족', text: `${n}${iga(n)} 모자라 ${pct(rs)}% 쉬었어요`, hint: `${n}${eul(n)} 실어 오는 생산 건물이나 열차를 늘려 보세요` };
      }
      if (rf >= AUDIT.minRatio) {
        const n = CARGO[b.product].name;
        return { b, kind: 'full', ratio: rf, tag: '실어 갈 열차 없음', text: `완성된 ${n}${iga(n)} 쌓여 ${pct(rf)}% 멈췄어요`, hint: '이 노선 열차에 화물칸을 더 붙여 보세요' };
      }
      return null;
    }
    if (b.kind === 'producer') {
      const r = a.full / a.t;
      if (r < AUDIT.minRatio) return null;
      if (!b.connected) return { b, kind: 'cut', ratio: r, tag: '선로 없음', text: '선로와 이어지지 않아 캔 자원이 쌓이기만 해요', hint: '바로 옆으로 선로가 지나가게 해 보세요' };
      return { b, kind: 'full', ratio: r, tag: '창고 가득', text: `창고가 가득 차 ${pct(r)}% 멈췄어요`, hint: '화물칸을 더 붙이거나 노선을 짧게 해 보세요' };
    }
    if (b.kind === 'depot') {
      const r = a.full / a.t;
      if (r < AUDIT.minRatio) return null;
      return { b, kind: 'full', ratio: r, tag: '가득 참', text: `${pct(r)}% 동안 가득 차 있었어요`, hint: '꺼내기 노선을 만들거나 업그레이드해 보세요' };
    }
    return null;
  }

  // 지금 막힌 건물들 (수첩 「점검」 탭 · 지도 주황 말풍선). UI 갱신 때 불러 준다
  refresh() {
    const all = this.registry.all().filter(b => b.kind !== 'city' && b.kind !== 'facility');
    this.issues = all.map(b => this.issueOf(b)).filter(Boolean).sort((x, y) => y.ratio - x.ratio);
    this.flags = new Map(this.issues.map(x => [x.b, x]));
    return this.issues;
  }
}
