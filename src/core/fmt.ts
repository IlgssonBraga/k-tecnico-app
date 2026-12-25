const n1 = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
/** ₩ 1,2 bi / ₩ 350 mi / ₩ 15 mil */
export function won(v: number): string {
  const s = v < 0 ? '−' : ''; const a = Math.abs(v);
  if (a >= 1e9) return `${s}₩\u00a0${n1(a / 1e9)}\u00a0bi`; if (a >= 1e6) return `${s}₩\u00a0${Math.round(a / 1e6)}\u00a0mi`; if (a >= 1e3) return `${s}₩\u00a0${n1(a / 1e3)}\u00a0mil`; return `${s}₩\u00a0${Math.round(a)}`;
}
export const num = (v: number) => Math.round(v).toLocaleString('pt-BR');
export const dec = (v: number, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
