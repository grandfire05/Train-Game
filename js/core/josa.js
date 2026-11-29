// 한국어 조사 (v6.9): 여러 서비스에 흩어져 있던 받침 판별을 한곳으로 (DRY)
export function hasBatchim(word) { const c = word.charCodeAt(word.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; }
export const iga = w => (hasBatchim(w) ? '이' : '가');
export const eul = w => (hasBatchim(w) ? '을' : '를');
// 「으로/로」: 받침이 없거나 ㄹ 받침이면 「로」
export function euro(word) { const c = word.charCodeAt(word.length - 1) - 0xAC00; return c >= 0 && c % 28 !== 0 && c % 28 !== 8 ? '으로' : '로'; }
