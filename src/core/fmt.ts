const n1 = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
/** ₩ 1,2 bi / ₩ 350 mi / ₩ 15 mil */
export function won(v: number): string {
  const s = v < 0 ? '−' : ''; const a = Math.abs(v);
  if (a >= 1e9) return `${s}₩\u00a0${n1(a / 1e9)}\u00a0bi`; if (a >= 1e6) return `${s}₩\u00a0${Math.round(a / 1e6)}\u00a0mi`; if (a >= 1e3) return `${s}₩\u00a0${n1(a / 1e3)}\u00a0mil`; return `${s}₩\u00a0${Math.round(a)}`;
}
/** Tempo jogado: "menos de 1 min", "42 min", "3 h 05 min". */
export function duracao(seg: number): string { const m = Math.floor(seg / 60); return m < 1 ? 'menos de 1 min' : m < 60 ? `${m} min` : `${Math.floor(m / 60).toLocaleString('pt-BR')} h ${String(m % 60).padStart(2, '0')} min`; }
/** Data e hora reais do aparelho: "hoje às 14:20", "ontem às 09:05", "12/03/2027 às 20:00". */
export function quandoFoi(ms: number, agora = Date.now()): string {
  const d = new Date(ms), a = new Date(agora), dois = (n: number) => String(n).padStart(2, '0'); const ontem = new Date(a.getFullYear(), a.getMonth(), a.getDate() - 1);
  const dia = d.toDateString() === a.toDateString() ? 'hoje' : d.toDateString() === ontem.toDateString() ? 'ontem' : `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`; return `${dia} às ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}
export const num = (v: number) => Math.round(v).toLocaleString('pt-BR');
export const dec = (v: number, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
