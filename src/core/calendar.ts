import type { Competicao, Fixture, LeagueId, Turno } from './types';
import { Rng, hash } from './rng';
import { janelasFifa, REGRAS } from '../data/rules';

/**
 * Um turno todos-contra-todos pelo método do círculo. O mando alterna a cada rodada.
 * Com número ímpar de times, um folga por rodada.
 */
export function turnoUnico(times: string[]): [string, string][][] {
  const par = times.length % 2 === 0; const n = par ? times.length - 1 : times.length; const extra = par ? times[n] : null;
  const rods: [string, string][][] = [];
  for (let r = 0; r < n; r++) {
    const l: [string, string][] = [];
    for (let i = 0; i < n; i++) {
      const j = (((r - i) % n) + n) % n; const d = (((j - i) % n) + n) % n;
      if (d === 0) { if (extra) l.push(r % 2 ? [times[i], extra] : [extra, times[i]]); }
      else if (d % 2 === 1) l.push([times[i], times[j]]);
    }
    rods.push(l);
  }
  return rods;
}
export const novoFix = (id: string, lg: Competicao, rod: number, h: string, a: string, grp?: string): Fixture => ({ id, lg, rod, h, a, hs: 0, as: 0, ok: false, gols: [], ...(grp ? { grp } : {}) });

export function gerarJogos(r: Rng, lg: LeagueId, times: string[]): Fixture[] {
  const out: Fixture[] = []; let rod = 1; let base: [string, string][][] = [];
  for (let t = 0; t < REGRAS[lg].turnos; t++) {
    if (t % 2 === 0) base = turnoUnico(r.shuffle([...times]));
    const l = t % 2 === 0 ? base : base.map((x) => x.map(([a, b]) => [b, a] as [string, string]));
    for (const jogos of l) { for (const [h, a] of jogos) out.push(novoFix(`${lg}-${rod}-${h}-${a}`, lg, rod, h, a)); rod++; }
  }
  return out;
}
export const totalRodadas = (lg: LeagueId, n: number) => (n % 2 === 0 ? n - 1 : n) * REGRAS[lg].turnos;

const iso = (d: Date) => d.toISOString().slice(0, 10);
export const somaDias = (d: string, n: number) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return iso(x); };
const diaSem = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay();
/** N-ésimo dia da semana do mês (mês 1–12); n = -1 é o último. */
function enesimo(ano: number, mes: number, dia: number, n: number) {
  if (n < 0) { const d = new Date(Date.UTC(ano, mes, 0)); while (d.getUTCDay() !== dia) d.setUTCDate(d.getUTCDate() - 1); return iso(d); }
  const d = new Date(Date.UTC(ano, mes - 1, 1)); while (d.getUTCDay() !== dia) d.setUTCDate(d.getUTCDate() + 1); d.setUTCDate(d.getUTCDate() + (n - 1) * 7); return iso(d);
}
/** Datas da Copa no ano civil, pelo padrão da edição 2026-27: a fase final em maio e junho e o começo da edição seguinte de junho a agosto. */
export function datasCopa(ano: number): [number, string][] {
  const qf = enesimo(ano, 5, 3, 3);
  return [[6, qf], [7, somaDias(qf, 7)], [8, enesimo(ano, 6, 6, 1)], [1, enesimo(ano, 6, 6, 3)], [2, enesimo(ano, 7, 6, 1)], [3, enesimo(ano, 7, 3, 3)], [4, enesimo(ano, 7, 3, -1)], [5, enesimo(ano, 8, 3, 3)]];
}

/** Pré-temporada em janeiro e fevereiro, ligas do fim de fevereiro ao fim de novembro, Copa e Sub-18 encaixados e playoffs em dezembro. */
export function gerarTurnos(ano: number, rk1: number, rk2: number): Turno[] {
  const total = Math.max(rk1, rk2); const copa = datasCopa(ano); const final = copa.find(([f]) => f === 8)![1]; const daCopa = new Set(copa.map(([, d]) => d));
  const sabs: string[] = []; let ini = `${ano}-02-25`; while (diaSem(ini) !== 6) ini = somaDias(ini, 1); for (let d = ini; d < `${ano}-12-01`; d = somaDias(d, 7)) if (d !== final) sabs.push(d);
  const quartas = sabs.slice(4, -4).map((d) => somaDias(d, 4)).filter((d) => !daCopa.has(d)); const datas = sabs.slice(0, total); const falta = total - datas.length;
  for (let i = 0; i < falta; i++) datas.push(quartas[Math.floor(((i + 0.5) * quartas.length) / falta)]);
  datas.sort();
  // a liga mais curta folga nas datas FIFA e, se sobrar, em turnos espalhados
  const fifa = janelasFifa(ano), naFifa = datas.flatMap((d, i) => (fifa.some((j) => d >= j.ini && d <= j.fim) ? [i] : []));
  const mapa = (n: number) => { const l: (number | null)[] = Array(total).fill(null); const livres = total - n; const f = new Set<number>(naFifa.slice(0, livres)); for (let i = 0; i < livres && f.size < livres; i++) f.add(Math.floor(((i + 1) * total) / (livres + 1))); let k = 1; for (let i = 0; i < total; i++) if (!f.has(i) && k <= n) l[i] = k++; return l; };
  const m1 = mapa(rk1), m2 = mapa(rk2);
  let out: Turno[] = datas.map((d, i) => ({ data: d, k1: m1[i], k2: m2[i] }));
  let pre = enesimo(ano, 1, 6, 1); for (let i = 0; i < 4; i++) { out.push({ data: pre, k1: null, k2: null, pre: true }); pre = somaDias(pre, 14); }
  for (let i = 0; i < 4; i++) out.push({ data: iso(new Date(Date.UTC(ano, 11, 2 + i * 4))), k1: null, k2: null, po: i + 1 });
  out.sort((a, b) => (a.data < b.data ? -1 : 1)); out = encaixarCopa(ano, out, ''); marcarJovem(ano, out); return out;
}
/** Põe as fases da Copa posteriores a `depois`. As duas primeiras só têm times menores e dividem a data com a liga. */
export function encaixarCopa(ano: number, l: Turno[], depois: string, pular: (f: number) => boolean = () => false): Turno[] {
  const out = [...l];
  for (const [f, d0] of datasCopa(ano)) {
    if (d0 <= depois || pular(f)) continue; const mesmo = out.find((t) => t.data === d0 && !t.po); if (f <= 2 && mesmo) { mesmo.copa = f; continue; }
    let d = d0; while (out.some((t) => t.data === d)) d = somaDias(d, 1); out.push({ data: d, k1: null, k2: null, copa: f });
  }
  return out.sort((a, b) => (a.data < b.data ? -1 : 1));
}
/** Sub-18: 1º turno a partir de março, Copa de Verão em julho e agosto e 2º turno a partir do fim de agosto. */
export function marcarJovem(ano: number, l: Turno[]) {
  const por = (de: string, n: number, q: number, sab: boolean) => { for (const t of l) if (q > 0 && !t.po && !t.pre && t.data >= de && (!sab || diaSem(t.data) === 6)) { t.jr = n++; q--; } };
  por(`${ano}-03-05`, 1, 9, true); por(`${ano}-07-08`, 10, 7, false); por(`${ano}-08-26`, 17, 9, true);
}

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export function dataBr(iso: string) { const d = new Date(iso + 'T00:00:00Z'); return `${DIA[d.getUTCDay()]}, ${d.getUTCDate()} ${MES[d.getUTCMonth()]}`; }

// ------------------------------------------------------------------ horário e estação
export type Estacao = 'primavera' | 'verao' | 'outono' | 'inverno';
export const ESTACAO_NOMES: Record<Estacao, string> = { primavera: 'Primavera', verao: 'Verão', outono: 'Outono', inverno: 'Inverno' };
export const estacaoDe = (data: string): Estacao => { const m = +data.slice(5, 7); return m <= 2 || m === 12 ? 'inverno' : m <= 5 ? 'primavera' : m <= 8 ? 'verao' : 'outono'; };
/** Tempo na hora do jogo. */
export type Tempo = 'limpo' | 'nublado' | 'chuva' | 'temporal' | 'neve';
export const TEMPO_NOMES: Record<Tempo, string> = { limpo: 'Tempo aberto', nublado: 'Nublado', chuva: 'Chuva', temporal: 'Temporal', neve: 'Neve' };
export const TEMPO_AVISO: Partial<Record<Tempo, string>> = { chuva: 'Campo molhado: a bola corre mais e os passes erram mais.', temporal: 'Campo pesado: domínio difícil, goleiro solta mais bola e o time cansa mais.', neve: 'Gramado com neve: a bola prende, os jogadores escorregam e cansam mais.' };
export const molhado = (t: Tempo) => t === 'chuva' || t === 'temporal' || t === 'neve';
/** Chance de chuva e de neve em %, mês a mês. Julho e agosto são a época das monções (aproximado pelo clima de Seul). */
const CHUVA = [4, 6, 12, 15, 15, 20, 38, 32, 16, 9, 10, 6], NEVE = [22, 18, 8, 0, 0, 0, 0, 0, 0, 0, 0, 18];
export interface Clima { tempo: Tempo; data: string; hora: string; estacao: Estacao; temp: number; noite: boolean }
/** Média de temperatura à tarde em Seul, mês a mês (aproximada). */
const TEMP = [2, 5, 11, 18, 23, 27, 29, 30, 26, 20, 12, 4];
/**
 * Horários por estação. Tarde na primavera (14h e 16h30) e 19h30 no meio de semana seguem a tabela real de 2026;
 * noite no verão e mistura no outono são SUPOSIÇÃO.
 */
const HORAS: Record<Estacao, string[]> = { primavera: ['14:00', '14:00', '16:30', '16:30'], verao: ['19:00', '19:00', '19:30', '20:00'], outono: ['14:00', '16:30', '16:30', '19:00'], inverno: ['14:00', '14:00', '14:00', '16:30'] };
export function climaDe(f: Pick<Fixture, 'id' | 'lg'>, data: string): Clima {
  const s = hash(`${f.id}-${data}`), fds = diaSem(data) === 6; const dia = fds && f.lg !== 'jr' && f.lg !== 'po' && f.lg !== 'copa' && (s >>> 5) % 5 < 2 ? somaDias(data, 1) : data; const estacao = estacaoDe(dia);
  const hora = f.lg === 'jr' ? (estacao === 'verao' ? ['18:00', '19:00'] : ['10:00', '13:00', '15:00'])[s % (estacao === 'verao' ? 2 : 3)] : fds ? HORAS[estacao][s % 4] : estacao === 'inverno' ? '19:00' : '19:30';
  const h = +hora.slice(0, 2); const temp = Math.round(TEMP[+dia.slice(5, 7) - 1] - (h >= 18 ? 5 : h < 12 ? 4 : 0) + (((s >>> 9) % 9) - 4));
  const mes = +dia.slice(5, 7) - 1, q = (s >>> 13) % 100, tempo: Tempo = q < NEVE[mes] && temp <= 4 ? 'neve' : q >= NEVE[mes] && q < NEVE[mes] + CHUVA[mes] ? (mes >= 5 && mes <= 8 && (s >>> 21) % 4 === 0 ? 'temporal' : 'chuva') : (s >>> 23) % 3 === 0 ? 'nublado' : 'limpo';
  return { tempo, data: dia, hora, estacao, temp: tempo === 'neve' ? Math.min(temp, 1) : molhado(tempo) ? temp - 3 : temp, noite: h >= 19 || (h >= 17 && estacao === 'inverno') };
}
