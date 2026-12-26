/** Leitura do jogo depois do apito: guarda o essencial em poucos números e explica o que pesou. */
import { clamp } from './rng';

export type FimChute = 'gol' | 'defesa' | 'fora' | 'trave' | 'bloqueio' | 'anulado';
export const FINS: FimChute[] = ['gol', 'defesa', 'fora', 'trave', 'bloqueio', 'anulado'];
export const FIM_NOMES: Record<FimChute, string> = { gol: 'Gol', defesa: 'Defesa do goleiro', fora: 'Para fora', trave: 'Na trave', bloqueio: 'Travado pela zaga', anulado: 'Gol anulado' };
export const TIPO_NOMES = ['', 'pênalti', 'falta direta', 'jogada de bola parada', 'de cabeça'];
export const COLS = 12, LINS = 8;
/**
 * `s`: [minuto, time, metros até a linha do gol, lateral 0–68, gol esperado ×100, desfecho, tipo]; `p`: quem chutou, na mesma ordem.
 * `h`: presença com a bola por time, 12×8 casas de 0 a 9, sempre atacando para a direita. `e`: fôlego médio no fim. `v`: expulsões.
 */
export interface Analise { s: number[][]; p: string[]; h: [string, string]; e: [number, number]; v: [number, 0 | 1][] }
export interface ChuteVisto { m: number; t: 0 | 1; x: number; y: number; xg: number; fim: FimChute; tipo: number; pid: string }
export const chutesDe = (a: Analise): ChuteVisto[] => a.s.map((q, i) => ({ m: q[0], t: q[1] as 0 | 1, x: q[2], y: q[3], xg: q[4] / 100, fim: FINS[q[5]], tipo: q[6], pid: a.p[i] }));
export function empacotarCalor(l: ArrayLike<number>): string { const mx = Math.max(1, ...Array.from(l)); return Array.from(l, (v) => Math.round((v / mx) * 9)).join(''); }
/** Fatia dos ataques no terço final por lado do campo: esquerda, centro e direita de quem ataca. */
export function lados(h: string): [number, number, number] { const o = [0, 0, 0]; for (let y = 0; y < LINS; y++) for (let x = 8; x < COLS; x++) o[y < 3 ? 0 : y < 5 ? 1 : 2] += +h[y * COLS + x] || 0; const s = o[0] + o[1] + o[2] || 1; return [o[0] / s, o[1] / s, o[2] / s]; }

/** De duas a quatro frases, da mais importante para a menos. */
export function explicar(a: Analise, est: number[] | undefined, nomes: [string, string]): string[] {
  const l = chutesDe(a), gols = [0, 1].map((t) => l.filter((c) => c.t === t && c.fim === 'gol')), xg = [0, 1].map((t) => l.filter((c) => c.t === t).reduce((s, c) => s + c.xg, 0)); const f1 = (v: number) => v.toFixed(1).replace('.', ','); const out: [number, string][] = []; const g = [gols[0].length, gols[1].length]; const dif = g[0] - g[1], v = dif > 0 ? 0 : 1, d = v ? 0 : 1; const plural = (n: number, s: string) => `${n} ${s}${n === 1 ? '' : 's'}`;
  if (dif) {
    if (xg[v] < xg[d] - 0.3) out.push([10, `O ${nomes[d]} criou mais (${f1(xg[d])} gols esperados contra ${f1(xg[v])}), mas o ${nomes[v]} foi muito mais eficiente.`]); else if (g[v] - xg[v] > 1.1) out.push([9, `O ${nomes[v]} aproveitou bem: ${plural(g[v], 'gol')} em chances que valiam ${f1(xg[v])}.`]); else if (xg[v] > xg[d] + 0.8) out.push([8, `O ${nomes[v]} mandou no jogo: ${f1(xg[v])} gols esperados contra ${f1(xg[d])}.`]); else out.push([4, `O ${nomes[v]} venceu nos detalhes: ${f1(xg[v])} gols esperados contra ${f1(xg[d])}.`]);
  } else if (Math.abs(xg[0] - xg[1]) > 0.9) { const m = xg[0] > xg[1] ? 0 : 1; out.push([9, `O ${nomes[m]} merecia mais: teve ${f1(xg[m])} gols esperados contra ${f1(xg[m ? 0 : 1])} e não venceu.`]); } else out.push([4, 'Jogo equilibrado: os dois criaram chances parecidas.']);
  for (const t of [0, 1] as const) {
    const o = t ? 0 : 1, bp = gols[t].filter((c) => c.tipo === 2 || c.tipo === 3).length, pe = gols[t].filter((c) => c.tipo === 1).length; if (bp) out.push([5 + bp * 1.5, `A bola parada rendeu ${plural(bp, 'gol')} ao ${nomes[t]}.`]); if (pe && Math.abs(dif) <= pe) out.push([6, `${pe === 1 ? 'Um pênalti pesou' : 'Os pênaltis pesaram'} a favor do ${nomes[t]}.`]);
    const perdido = l.filter((c) => c.t === t && c.tipo === 1 && c.fim !== 'gol').length; if (perdido && dif * (t ? -1 : 1) <= 0) out.push([7, `O ${nomes[t]} desperdiçou ${perdido === 1 ? 'um pênalti' : `${perdido} pênaltis`}.`]);
    const v0 = a.v.find((x) => x[1] === t); if (v0) { const dep = gols[o].filter((c) => c.m >= v0[0]).length; out.push([dep ? 8.5 : 5, `O ${nomes[t]} ficou com um a menos aos ${v0[0]} minutos${dep ? ` e levou ${plural(dep, 'gol')} depois disso` : ', mas segurou o time em pé'}.`]); }
    const tarde = gols[o].filter((c) => c.m >= 75).length; if (tarde && a.e[t] < a.e[o] - 4) out.push([6.5, `O ${nomes[t]} cansou: terminou com ${Math.round(a.e[t])}% de fôlego e levou ${plural(tarde, 'gol')} no fim.`]);
    const q = lados(a.h[t]), i = q[0] > q[2] ? 0 : 2; if (q[i] > 0.46 && a.s.length > 6) out.push([2 + q[i], `O ${nomes[t]} atacou mais pela ${i ? 'direita' : 'esquerda'}: ${Math.round(q[i] * 100)}% das ações no ataque.`]);
  }
  if (est) { const p = est[8], m = p >= 57 ? 0 : 1; if ((p >= 57 || p <= 43) && xg[m] < xg[m ? 0 : 1]) out.push([5.5, `Ter a bola não bastou ao ${nomes[m]}: ${m ? 100 - p : p}% de posse e menos chances que o rival.`]); }
  const r = out.sort((x, y) => y[0] - x[0]).slice(0, 4).map((x) => x[1]); if (r.length < 2 && dif === 0 && !l.length) r.push('Ninguém conseguiu finalizar.'); else if (r.length < 2) { const t = clamp(xg[0] >= xg[1] ? 0 : 1, 0, 1), n = l.filter((c) => c.t === t); const c = [...n].sort((x, y) => y.xg - x.xg)[0]; r.push(c ? `A melhor chance do ${nomes[t]} foi aos ${c.m} minutos: ${FIM_NOMES[c.fim].toLowerCase()}.` : 'Quase não houve finalizações.'); } return r;
}
